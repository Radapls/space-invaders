export interface GitHubRepo {
  name: string;
  full_name: string;
  fork: boolean;
}

export interface GitHubCommit {
  sha: string;
  commit: { author: { date: string } | null };
}

async function request<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get('X-RateLimit-Remaining');
      const reset = response.headers.get('X-RateLimit-Reset');
      if (remaining === '0' && reset) {
        const resetAt = new Date(Number(reset) * 1000).toLocaleTimeString();
        throw new Error(`GitHub API rate limit reached. Try again after ${resetAt}, or choose a single repository to use fewer requests.`);
      }
      throw new Error('GitHub denied this request (403). The public API may be rate limited; wait a while and try again, or choose a single repository.');
    }
    throw new Error(response.status === 404 ? 'GitHub user or repository was not found.' : `GitHub API error: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const searchUsers = (query: string): Promise<{ items: { login: string }[] }> =>
  request(`/api/search/users?q=${encodeURIComponent(query)}`);

export const fetchRepos = (username: string): Promise<GitHubRepo[]> =>
  request<GitHubRepo[]>(`/api/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`);

export const fetchRepoCommits = (repo: string): Promise<GitHubCommit[]> =>
  request<GitHubCommit[]>(`/api/repos/${repo}/commits?per_page=100`);

export async function fetchAllCommits(repos: GitHubRepo[]): Promise<GitHubCommit[]> {
  const commits: GitHubCommit[] = [];
  for (const repo of repos.filter(repo => !repo.fork)) {
    try {
      commits.push(...await fetchRepoCommits(repo.full_name));
    } catch (error) {
      // GitHub returns 409 for repositories with no commit history.
      if (error instanceof Error && error.message.includes('409')) continue;
      throw error;
    }
  }
  return commits;
}
