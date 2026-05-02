const router = require('express').Router();
const Document = require('../models/Document');
const { auth } = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
  try {
    const { collection, data } = req.body;
    if (!collection || !data) return res.status(400).json({ msg: 'collection and data required' });
    const doc = await Document.create({ userId: req.user._id, collection, data });
    res.json(doc);
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

router.get('/', auth, async (req, res) => {
  try {
    const cols = await Document.distinct('collection', { userId: req.user._id });
    res.json(cols);
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

router.get('/:collection', auth, async (req, res) => {
  try {
    const docs = await Document.find({ userId: req.user._id, collection: req.params.collection }).sort({ createdAt: -1 });
    res.json(docs);
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const doc = await Document.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { data: req.body.data }, { new: true });
    if (!doc) return res.status(404).json({ msg: 'Document not found' });
    res.json(doc);
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const doc = await Document.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!doc) return res.status(404).json({ msg: 'Document not found' });
    res.json({ msg: 'Deleted' });
  } catch (err) { res.status(500).json({ msg: err.message }); }
});

module.exports = router;
