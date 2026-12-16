const express = require('express');
const { authenticate } = require('../middleware/auth');
const { s3, bucket, objectUrl, readJson, writeJson, listPaintingKeys } = require('../lib/objectStorage');
const { safeDecode } = require('../lib/textUtils');
const router = express.Router();

// Admin-chosen home page paintings, stored by painting file ID:
//  - home/hero.json: { id, updatedAt }, the full-screen main image
//  - home/slider.json: { ids: [...], updatedAt }, the "Impression of watercolor" slider, in order
//  - home/text.json: { en: {...}, sr: {...}, updatedAt }, the page text (fields below)
// Until one is saved, the frontend shows its bundled images and translations.
const HERO_KEY = 'home/hero.json';
const SLIDER_KEY = 'home/slider.json';
const TEXT_KEY = 'home/text.json';
// Mirrors HOME_TEXT_FIELDS and HOME_TEXT_MAX_LENGTH in src/utils/homeText.js
// (the field names are the translation keys)
const TEXT_FIELDS = ['welcome', 'welcome_name', 'about1', 'about2', 'slider'];
const TEXT_LANGS = ['en', 'sr'];
const MAX_TEXT_LENGTH = 500;
const ID_PATTERN = /^\d+(\.\d+)?$/;
const MAX_PAINTINGS = 30;
const isPaintingId = (id) => typeof id === 'string' && ID_PATTERN.test(id);

// Save a home setting, or delete it (value null) so the frontend uses its bundled images
const saveOrClear = (key, value) => value === null
  ? s3.deleteObject({ Bucket: bucket, Key: key }).promise()
  : writeJson(key, { ...value, updatedAt: new Date().toISOString() });

// Current URL and titles for each stored ID; deleted paintings are left out.
async function resolvePaintings(ids) {
  if (!ids.length) return [];
  // Two folder listings in total; for one painting, list only its own files
  const keys = await listPaintingKeys(ids.length === 1 ? `${ids[0]}.` : '');
  const paintings = await Promise.all(ids.map(async (id) => {
    const key = keys.get(id);
    if (!key) return null;
    try {
      const { Metadata = {} } = await s3.headObject({ Bucket: bucket, Key: key }).promise();
      if (Metadata.deleted === 'true') return null;
      // titlesrb is URI-encoded in storage (object metadata is ASCII-only)
      return { id, url: objectUrl(key), title: Metadata.title || '', titlesrb: safeDecode(Metadata.titlesrb || '') };
    } catch (err) {
      console.error(`Failed to resolve painting ${id}:`, err);
      return null;
    }
  }));
  return paintings.filter(Boolean);
}

// GET /api/home/slider — public. `customized` is false until the admin saves a selection.
router.get('/slider', async (req, res) => {
  try {
    const { ids } = await readJson(SLIDER_KEY, { ids: null });
    res.json({ customized: Array.isArray(ids), paintings: await resolvePaintings(ids || []) });
  } catch (err) {
    console.error('Error reading home slider:', err);
    res.status(500).json({ error: 'Failed to fetch slider paintings' });
  }
});

// PUT /api/home/slider — authenticated; body { ids: [...] } in display order,
// or { ids: null } to go back to the bundled images.
router.put('/slider', authenticate, async (req, res) => {
  try {
    const { ids } = req.body;
    if (ids !== null && !(Array.isArray(ids) && ids.every(isPaintingId))) {
      return res.status(400).json({ error: 'Invalid painting IDs' });
    }
    const unique = ids && [...new Set(ids)];
    if (unique?.length > MAX_PAINTINGS) {
      return res.status(400).json({ error: `Choose at most ${MAX_PAINTINGS} paintings` });
    }

    // The editor already has each painting's URL and title, so nothing is resolved here
    await saveOrClear(SLIDER_KEY, ids === null ? null : { ids: unique });
    res.json({ success: true, customized: ids !== null });
  } catch (err) {
    console.error('Error updating home slider:', err);
    res.status(500).json({ error: 'Failed to update slider paintings' });
  }
});

// GET /api/home/hero — public. `painting` is null until the admin picks one
// (or if the chosen painting was deleted).
router.get('/hero', async (req, res) => {
  try {
    const { id } = await readJson(HERO_KEY, { id: null });
    const [painting = null] = await resolvePaintings(id ? [id] : []);
    res.json({ customized: Boolean(id), painting });
  } catch (err) {
    console.error('Error reading home hero:', err);
    res.status(500).json({ error: 'Failed to fetch the main image' });
  }
});

// PUT /api/home/hero — authenticated; body { id }, or { id: null } for the bundled image.
router.put('/hero', authenticate, async (req, res) => {
  try {
    const { id } = req.body;
    if (id !== null && !isPaintingId(id)) {
      return res.status(400).json({ error: 'Invalid painting ID' });
    }
    await saveOrClear(HERO_KEY, id === null ? null : { id });
    res.json({ success: true, customized: id !== null });
  } catch (err) {
    console.error('Error updating home hero:', err);
    res.status(500).json({ error: 'Failed to update the main image' });
  }
});

// GET /api/home/text — public. `text` is { en: {...}, sr: {...} }, or null until
// the admin saves the text (the frontend then shows the original translations).
router.get('/text', async (req, res) => {
  try {
    // `|| {}` in case the stored file is just `null`
    const { updatedAt, ...text } = (await readJson(TEXT_KEY, {})) || {};
    const customized = Object.keys(text).length > 0;
    res.json({ customized, text: customized ? text : null });
  } catch (err) {
    console.error('Error reading home text:', err);
    res.status(500).json({ error: 'Failed to fetch the home page text' });
  }
});

// PUT /api/home/text — authenticated; body { text: { en: {welcome, ...}, sr: {...} } },
// or { text: null } to go back to the original translations.
router.put('/text', authenticate, async (req, res) => {
  try {
    const { text } = req.body;
    const valid = text === null || (text && TEXT_LANGS.every(lang => TEXT_FIELDS.every(field => {
      const value = text[lang]?.[field];
      return typeof value === 'string' && value.length <= MAX_TEXT_LENGTH;
    })));
    if (!valid) return res.status(400).json({ error: 'Invalid home page text' });

    // Keep only the known fields
    const clean = text && Object.fromEntries(TEXT_LANGS.map(lang => [
      lang, Object.fromEntries(TEXT_FIELDS.map(field => [field, text[lang][field]])),
    ]));
    await saveOrClear(TEXT_KEY, clean);
    res.json({ success: true, customized: text !== null });
  } catch (err) {
    console.error('Error updating home text:', err);
    res.status(500).json({ error: 'Failed to update the home page text' });
  }
});

module.exports = router;
