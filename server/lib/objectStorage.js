const AWS = require('aws-sdk');

const s3 = new AWS.S3({
  endpoint: process.env.ORACLE_ENDPOINT,
  s3ForcePathStyle: true,
  accessKeyId: process.env.ORACLE_ACCESS_KEY_ID,
  secretAccessKey: process.env.ORACLE_SECRET_ACCESS_KEY,
  region: 'eu-frankfurt-1',
});

const bucket = process.env.ORACLE_BUCKET_NAME;

const objectUrl = (key) => `${process.env.ORACLE_ENDPOINT}/${bucket}/${key}`;

// Read a JSON document from the bucket; returns a copy of `fallback` if it doesn't exist yet.
async function readJson(key, fallback) {
  try {
    const result = await s3.getObject({ Bucket: bucket, Key: key }).promise();
    return JSON.parse(result.Body.toString('utf-8'));
  } catch (err) {
    if (err.code === 'NoSuchKey') return JSON.parse(JSON.stringify(fallback));
    throw err;
  }
}

async function writeJson(key, data) {
  await s3.putObject({
    Bucket: bucket,
    Key: key,
    Body: JSON.stringify(data),
    ContentType: 'application/json',
  }).promise();
}

// Upload a multer file under `${prefix}/images/` with a unique name; returns the key.
async function putImage(prefix, file) {
  const ext = file.originalname.split('.').pop().toLowerCase();
  const key = `${prefix}/images/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  await s3.putObject({
    Bucket: bucket, Key: key, Body: file.buffer, ContentType: file.mimetype,
  }).promise();
  return key;
}

// Best-effort delete of an image that's no longer referenced; logs instead of throwing.
async function deleteImage(key) {
  if (!key) return;
  await s3.deleteObject({ Bucket: bucket, Key: key }).promise()
    .catch(err => console.error('Failed to delete image:', key, err));
}

// Map of painting file ID (e.g. "8307125870236.506") → current image key.
// Paintings move between available/ and sold/, so the key isn't stable but the ID is.
// `idPrefix` narrows the listing, e.g. "8307125870236.506." for a single painting.
async function listPaintingKeys(idPrefix = '') {
  const keys = new Map();
  await Promise.all(['available', 'sold'].map(async (folder) => {
    let ContinuationToken;
    do {
      const page = await s3.listObjectsV2({ Bucket: bucket, Prefix: `${folder}/${idPrefix}`, ContinuationToken }).promise();
      for (const { Key } of page.Contents || []) {
        if (!Key.endsWith('.json')) keys.set(Key.split('/').pop().replace(/\.[^.]+$/, ''), Key);
      }
      ContinuationToken = page.NextContinuationToken;
    } while (ContinuationToken);
  }));
  return keys;
}

module.exports = { s3, bucket, objectUrl, readJson, writeJson, putImage, deleteImage, listPaintingKeys };
