import type { Person, TeamRef } from '@/types/project';
import { findPerson, query, type MockDatabase } from './mock/mockDb';
import { safe } from './serviceUtils';
import { teamService } from './teamService';
import { userService } from './userService';

export interface Directory {
  people: Person[];
  teams: TeamRef[];
}

export interface DirectoryService {
  /** People and teams that can be picked in project and member forms. */
  getDirectory(): Promise<Directory>;
  /** Forget cached accounts, e.g. after signing out. */
  reset(): void;
}

let remoteCache: Promise<Directory> | null = null;

/** Real accounts and teams from the Phase 1 API. Partial or empty when the user may not list them. */
async function fetchRemote(): Promise<Directory> {
  const [teamPage, userPage] = await Promise.all([
    safe(teamService.listTeams({ page: 0, size: 100, sortField: 'name', sortDirection: 'asc' }), null),
    safe(userService.searchUsers({ page: 0, size: 100, status: 'ACTIVE' }), null),
  ]);
  const teams = teamPage?.content ?? [];
  const people = new Map<string, Person>();
  teams.forEach((team) =>
    team.membersPreview.forEach((m) =>
      people.set(m.userId, { id: m.userId, fullName: m.fullName, email: '', avatarUrl: m.avatarUrl, teamName: team.name }),
    ),
  );
  (userPage?.content ?? []).forEach((u) =>
    people.set(u.id, {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      avatarUrl: u.avatarUrl,
      teamName: people.get(u.id)?.teamName ?? null,
    }),
  );
  return {
    people: [...people.values()],
    teams: teams.map((t) => ({ id: t.id, name: t.name, organizationId: t.organizationId })),
  };
}

function mergeById<T extends { id: string }>(primary: T[], extra: T[]): T[] {
  const known = new Set(primary.map((item) => item.id));
  return [...primary, ...extra.filter((item) => !known.has(item.id))];
}

export const directoryService: DirectoryService = {
  async getDirectory() {
    remoteCache ??= fetchRemote();
    const [remote, local] = await Promise.all([remoteCache, query((db) => ({ people: db.people, teams: db.teams }))]);
    return {
      people: mergeById(remote.people, local.people).sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi')),
      teams: mergeById(remote.teams, local.teams),
    };
  },
  reset() {
    remoteCache = null;
  },
};

/** Copy picked directory entries into the mock store so they stay resolvable. */
export function rememberPeople(db: MockDatabase, directory: Directory, ids: string[]): void {
  ids.forEach((id) => {
    if (findPerson(db, id)) return;
    const found = directory.people.find((p) => p.id === id);
    if (found) db.people.push(found);
  });
}

export function rememberTeam(db: MockDatabase, directory: Directory, id: string | null): void {
  if (!id || db.teams.some((t) => t.id === id)) return;
  const found = directory.teams.find((t) => t.id === id);
  if (found) db.teams.push(found);
}
