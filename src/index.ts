import { Game } from './game';
import { fetchAllCommits, fetchRepoCommits, fetchRepos, GitHubRepo, searchUsers } from './services/github';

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
const menuButton = document.getElementById('menu-button') as HTMLButtonElement;
let repos: GitHubRepo[] = [];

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
    document.body.classList.add('playing');
    game.start();
    canvas.focus();
    status.textContent = `${commits.length} commits loaded.`;
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Unable to load commits.';
  } finally {
    setBusy(false);
  }
}

const suggestions = document.getElementById('github-users') as HTMLDataListElement;
let typing: number | undefined;
usernameInput.addEventListener('input', () => {
  clearTimeout(typing);
  const query = usernameInput.value.trim();
  if (query.length < 2) return suggestions.replaceChildren();
  // wait for a pause: GitHub allows only 30 searches a minute
  typing = window.setTimeout(async () => {
    try {
      const { items } = await searchUsers(query);
      if (query === usernameInput.value.trim()) suggestions.replaceChildren(...items.map(user => new Option(user.login)));
    } catch {
      suggestions.replaceChildren(); // suggestions are optional; searching still works
    }
  }, 300);
});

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

menuButton.addEventListener('click', () => {
  game.stop();
  document.body.classList.remove('playing');
});

resetButton.addEventListener('click', () => {
  void startWith(() => repoSelect.value ? fetchRepoCommits(repoSelect.value) : fetchAllCommits(repos));
});
