const express = require('express');
const { authenticate } = require('../middleware/auth');
const { s3, bucket, objectUrl, readJson, writeJson, listPaintingKeys } = require('../lib/objectStorage');
const { safeDecode } = require('../lib/textUtils');
const router = express.Router();

// Paintings shown in the home page "Impression of watercolor" slider.
// Stored as home/slider.json: { ids: [fileId, ...], updatedAt }, in display order.
// Until it's saved, the frontend shows its bundled slider images.
const SLIDER_KEY = 'home/slider.json';
const ID_PATTERN = /^\d+(\.\d+)?$/;
const MAX_PAINTINGS = 30;

// Current URL and titles for each stored ID; deleted paintings are left out.
async function resolvePaintings(ids) {
  if (!ids.length) return [];
  const keys = await listPaintingKeys(); // 2 listings instead of a lookup per painting
  const paintings = await Promise.all(ids.map(async (id) => {
    const key = keys.get(id);
    if (!key) return null;
    try {
      const { Metadata = {} } = await s3.headObject({ Bucket: bucket, Key: key }).promise();
      if (Metadata.deleted === 'true') return null;
      // titlesrb is URI-encoded in storage (object metadata is ASCII-only)
      return { id, url: objectUrl(key), title: Metadata.title || '', titlesrb: safeDecode(Metadata.titlesrb || '') };
    } catch (err) {
      console.error(`Failed to resolve slider painting ${id}:`, err);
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
    if (ids === null) {
      await s3.deleteObject({ Bucket: bucket, Key: SLIDER_KEY }).promise();
      return res.json({ success: true, customized: false });
    }
    if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string' && ID_PATTERN.test(id))) {
      return res.status(400).json({ error: 'Invalid painting IDs' });
    }
    const unique = [...new Set(ids)];
    if (unique.length > MAX_PAINTINGS) {
      return res.status(400).json({ error: `Choose at most ${MAX_PAINTINGS} paintings` });
    }

    // The editor already has each painting's URL and title, so nothing is resolved here
    await writeJson(SLIDER_KEY, { ids: unique, updatedAt: new Date().toISOString() });
    res.json({ success: true, customized: true });
  } catch (err) {
    console.error('Error updating home slider:', err);
    res.status(500).json({ error: 'Failed to update slider paintings' });
  }
});

module.exports = router;
