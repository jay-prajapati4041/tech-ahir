const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');

const lookup = asyncHandler(async (req, res) => {
  const query = String(req.query.query || '').trim();
  if (query.length < 3) {
    return res.json({ success: true, message: 'Recipient search results', data: { users: [] } });
  }
  const normalized = query.toLowerCase();
  const phone = normalized.replace(/[^\d+]/g, '');
  const users = await User.find({
    status: 'ACTIVE',
    _id: { $ne: req.user._id },
    $or: [
      { email: { $regex: normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
      ...(phone ? [{ phone }] : []),
    ],
  }).select('name email phone').limit(8).lean();
  res.json({
    success: true,
    message: 'Recipient search results',
    data: { users: users.map((user) => ({ id: user._id, name: user.name, email: user.email })) },
  });
});

module.exports = { lookup };
