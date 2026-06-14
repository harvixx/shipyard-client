import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";
import User from "../models/User.js";
import https from "https";

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: "/api/auth/google/callback",
}, async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findOne({ googleId: profile.id });
    if (!user) {
      // Check if email already exists (GitHub user logging in with Google)
      user = await User.findOneAndUpdate(
        { email: profile.emails[0].value },
        { googleId: profile.id, name: profile.displayName, avatar: profile.photos[0].value },
        { upsert: true, returnDocument: 'after' } //  Mongoose warning fixed here
      );
    }
    return done(null, user);
  } catch (err) { done(err); }
}));

passport.use(new GitHubStrategy({
  clientID: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  callbackURL: process.env.GITHUB_CALLBACK_URL || "/api/auth/github/callback",
  scope: ["user:email"],
  customHeaders: { "User-Agent": "shipyard-app" },
  agent: new https.Agent({ rejectUnauthorized: false }) 
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const email = profile.emails?.[0]?.value;
    let user = await User.findOne({ githubId: profile.id });
    if (!user) {
      user = await User.findOneAndUpdate(
        { email },
        { githubId: profile.id, name: profile.displayName || profile.username, avatar: profile.photos[0].value },
        { upsert: true, returnDocument: 'after' } //  Mongoose warning fixed here
      );
    }
    return done(null, user);
  } catch (err) { done(err); }
}));