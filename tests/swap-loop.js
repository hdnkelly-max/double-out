// Regression: s3 swap loop must stay quiet (see _journey-core.js JSWAP)
process.env.JNAMES='Sam'; process.env.JOUT='win'; process.env.JSWAP='1'; require('./_journey-core.js');
