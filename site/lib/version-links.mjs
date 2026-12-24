/* The version menu's list and links. A published release never changes, so it reads later releases from versions.json. */

/** The site's own root: an older release is served at <root>v/<version>/. */
export const versionsRoot = (base) => base.replace(/v\/[^/]+\/$/, "");

/** True for a page of another release: the router of this one has no such page, so the browser must load it. */
export const leavesRelease = (base, path) => !path.startsWith(base) || /^v\/\d/.test(path.slice(base.length));

/** Every release in versions.json, newest first, then the entries of this build that are not versions. */
export function versionOptions(manifest, own) {
  const releases = manifest.versions.map(({ version, path, isCurrent }) => (
    isCurrent ? { id: version, label: `${version} · current`, href: manifest.base } : { id: version, label: version, href: path }
  ));
  return [...releases, ...own.slice(1)];
}
