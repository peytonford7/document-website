import jwt from 'jsonwebtoken';

process.env.ACCESS_TOKEN_SECRET = 'test-secret';

export const tokenFor = (username, options = { expiresIn: '1h' }) =>
    jwt.sign({ username }, process.env.ACCESS_TOKEN_SECRET, options);

export const authCookie = (username) => `token=${tokenFor(username)}`;
