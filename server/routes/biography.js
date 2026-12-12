const express = require('express');
const { authenticate } = require('../middleware/auth');
const { objectUrl, readJson, writeJson, putImage, deleteImage } = require('../lib/objectStorage');
const upload = require('../lib/upload');
const router = express.Router();

// Editable sections of the Biography page; each is stored as biography/<section>.json
const SECTIONS = ['artist', 'watercolor'];
const LANGS = ['en', 'sr'];
const TEXT_FIELDS = ['title', 'subtitle', 'section1', 'section2'];
const IMAGE_FIELDS = ['image1', 'image2'];

// Shape: { en: {title, subtitle, section1, section2}, sr: {...},
//          image1, image1Key, image2, image2Key, updatedAt }
// Missing fields fall back to the bundled translations/images on the frontend.
const dataKey = (section) => `biography/${section}.json`;
const readData = (section) => readJson(dataKey(section), {});

router.param('section', (req, res, next, section) =>
  SECTIONS.includes(section) ? next() : res.status(404).json({ error: 'Unknown section' })
);

// GET /api/biography/:section — public
router.get('/:section', async (req, res) => {
  try {
    res.json(await readData(req.params.section));
  } catch (err) {
    console.error('Error reading biography:', err);
    res.status(500).json({ error: 'Failed to fetch biography' });
  }
});

// PUT /api/biography/:section — authenticated; text fields as `en.title`, `sr.section1`, …
// plus optional `image1` / `image2` files that replace the current photos.
router.put(
  '/:section',
  authenticate,
  upload.fields(IMAGE_FIELDS.map(name => ({ name, maxCount: 1 }))),
  async (req, res) => {
    try {
      // Read the current data and upload any new photos in parallel
      const [data, uploaded] = await Promise.all([
        readData(req.params.section),
        Promise.all(IMAGE_FIELDS.map(async (name) => {
          const file = req.files?.[name]?.[0];
          return file ? [name, await putImage('biography', file)] : null;
        })),
      ]);

      for (const lang of LANGS) {
        data[lang] = data[lang] || {};
        for (const field of TEXT_FIELDS) {
          const value = req.body[`${lang}.${field}`];
          if (typeof value === 'string') data[lang][field] = value;
        }
      }

      const oldKeys = [];
      for (const [name, key] of uploaded.filter(Boolean)) {
        if (data[`${name}Key`]) oldKeys.push(data[`${name}Key`]);
        data[`${name}Key`] = key;
        data[name] = objectUrl(key);
      }

      data.updatedAt = new Date().toISOString();
      await writeJson(dataKey(req.params.section), data);

      // Remove replaced photos only after the new data is saved. Awaited because
      // Vercel may freeze the function as soon as the response is sent.
      await Promise.all(oldKeys.map(deleteImage));

      res.json({ success: true, biography: data });
    } catch (err) {
      console.error('Error updating biography:', err);
      res.status(500).json({ error: 'Failed to update biography' });
    }
  }
);

module.exports = router;
