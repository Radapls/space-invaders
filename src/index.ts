import { Game } from './game';
import { fetchAllCommits, fetchRepoCommits, fetchRepos, GitHubRepo } from './services/github';

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
if (!canvas) {
  throw new Error('Canvas no encontrado');
}

const game = new Game(canvas);
const resetButton = document.getElementById('reset-button') as HTMLButtonElement;
const form = document.getElementById('github-form') as HTMLFormElement;
const usernameInput = document.getElementById('github-user') as HTMLInputElement;
const repoSelect = document.getElementById('github-repo') as HTMLSelectElement;
const allButton = document.getElementById('all-commits-button') as HTMLButtonElement;
const startButton = document.getElementById('start-button') as HTMLButtonElement;
const status = document.getElementById('status') as HTMLParagraphElement;
const rules = document.getElementById('rules') as HTMLElement;
let repos: GitHubRepo[] = [];
let ready = false;

function setBusy(busy: boolean) {
  allButton.disabled = busy || repos.length === 0;
  startButton.disabled = busy || !repoSelect.value;
  usernameInput.disabled = busy;
}

async function startWith(loader: () => Promise<Awaited<ReturnType<typeof fetchRepoCommits>>>) {
  setBusy(true);
  status.textContent = 'Loading commits…';
  try {
    const commits = await loader();
    if (commits.length === 0) throw new Error('No commits found for this selection.');
    game.init(commits);
    game.start();
    ready = true;
    rules.hidden = false;
    canvas.hidden = false;
    resetButton.hidden = false;
    canvas.focus();
    status.textContent = `${commits.length} commits loaded. Play with the arrow keys and space bar.`;
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Unable to load commits.';
  } finally {
    setBusy(false);
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const username = usernameInput.value.trim();
  if (!username) return;
  setBusy(true);
  status.textContent = 'Finding repositories…';
  try {
    repos = await fetchRepos(username);
    repoSelect.replaceChildren(new Option('Choose a repository', ''));
    repos.forEach(repo => repoSelect.add(new Option(repo.name, repo.full_name)));
    repoSelect.disabled = repos.length === 0;
    allButton.disabled = repos.length === 0;
    startButton.disabled = true;
    status.textContent = repos.length ? `${repos.length} repositories found.` : 'No repositories found.';
  } catch (error) {
    repos = [];
    repoSelect.replaceChildren(new Option('Search for a user first', ''));
    repoSelect.disabled = true;
    status.textContent = error instanceof Error ? error.message : 'Unable to find repositories.';
  } finally {
    usernameInput.disabled = false;
  }
});

repoSelect.addEventListener('change', () => { startButton.disabled = !repoSelect.value; });
startButton.addEventListener('click', () => {
  if (repoSelect.value) void startWith(() => fetchRepoCommits(repoSelect.value));
});
allButton.addEventListener('click', () => void startWith(() => fetchAllCommits(repos)));

resetButton.addEventListener('click', () => {
  if (ready) void startWith(() => repoSelect.value ? fetchRepoCommits(repoSelect.value) : fetchAllCommits(repos));
});
