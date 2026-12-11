const express = require('express');
const { authenticate } = require('../middleware/auth');
const { objectUrl, readJson, writeJson, putImage, deleteImage } = require('../lib/objectStorage');
const upload = require('../lib/upload');
const router = express.Router();

const DATA_KEY = 'biography/data.json';
const LANGS = ['en', 'sr'];
const TEXT_FIELDS = ['title', 'subtitle', 'section1', 'section2'];
const IMAGE_FIELDS = ['image1', 'image2'];

// Shape: { en: {title, subtitle, section1, section2}, sr: {...},
//          image1, image1Key, image2, image2Key, updatedAt }
// Missing fields fall back to the bundled translations/images on the frontend.
const readData = () => readJson(DATA_KEY, {});

// GET /api/biography — public
router.get('/', async (req, res) => {
  try {
    res.json(await readData());
  } catch (err) {
    console.error('Error reading biography:', err);
    res.status(500).json({ error: 'Failed to fetch biography' });
  }
});

// PUT /api/biography — authenticated; text fields as `en.title`, `sr.section1`, …
// plus optional `image1` / `image2` files that replace the current photos.
router.put(
  '/',
  authenticate,
  upload.fields(IMAGE_FIELDS.map(name => ({ name, maxCount: 1 }))),
  async (req, res) => {
    try {
      // Read the current data and upload any new photos in parallel
      const [data, uploaded] = await Promise.all([
        readData(),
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
      await writeJson(DATA_KEY, data);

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
