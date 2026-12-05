# How updates go out

The repo root is the live site. Netlify publishes it as-is (see netlify.toml), no build step.

To release a new version:
1. Edit the game files in the repo root (index.html, js/*.js, assets/).
2. Run: python3 tools/release.py . BUILD_NUMBER notes.json /tmp/out
   (stamps APP_BUILD and the "Matt made this better!" notes, writes version.json and sw.js)
3. Copy /tmp/out/magical-waterpark/{index.html,version.json,sw.js} back into the repo root.
4. Commit and push to main. Netlify deploys it, and tablets show the Update button.
