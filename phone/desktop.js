// "How do you want to join?": on a Mac, an invite can go to the desktop app instead of this page. The app opens
// dachi:// links (main.js), and one of those is an invite with everything after the # as in any other.
const DOWNLOAD = 'https://github.com/melocule/tomodachi-desktop/releases/latest/download/Dachi-Desktop.dmg';

// The app is only for Macs. An iPad says it's a Mac, but you can touch it.
export const canHaveDesktop = ({ platform, maxTouchPoints }) => /^Mac/.test(platform ?? '') && !(maxTouchPoints > 1);

// The same invite, for the app to open.
export const appLink = (invite) => `dachi://join${new URL(invite).hash}`;

// And as it's copied when you download the app, which looks for it the first time it opens (downloadedWith in group.js). The mark
// says you chose the app for this group, so it needn't ask again.
export const copyForApp = (invite) => `${invite}&d=1`;

export { DOWNLOAD };
