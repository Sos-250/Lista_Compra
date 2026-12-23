// Replaces the gh-pages branch with the contents of dist/.
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const remote = git('remote', 'get-url', 'origin');
const name = git('config', 'user.name');
const email = git('config', 'user.email');

rmSync('dist/.git', { recursive: true, force: true });
const inDist = (...args) => execFileSync('git', ['-C', 'dist', ...args], { stdio: 'inherit' });
inDist('init', '-q', '-b', 'gh-pages');
inDist('add', '-A');
inDist('-c', `user.name=${name}`, '-c', `user.email=${email}`, 'commit', '-qm', 'Publish web');
inDist('push', '-f', remote, 'gh-pages');
