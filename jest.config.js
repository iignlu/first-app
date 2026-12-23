// Day boundaries are tested in Saudi time, whatever the machine's own time zone is
process.env.TZ = 'Asia/Riyadh';

module.exports = {
  preset: 'jest-expo',
};
