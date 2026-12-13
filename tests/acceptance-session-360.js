// Full-session acceptance at the smallest supported phone, 360x640 (backlog 74 and 75). The harness and every rule are in tests/acceptance-session.js; this file only picks the
// size, so the 390x844 and 360x640 sessions run as two tests (two shards, side by side) and each stays inside a shard's time cap.
// usage: node tests/acceptance-session-360.js [dir]
process.env.ACC_VIEWS = process.env.ACC_VIEWS || '360x640';
require('./acceptance-session.js');
