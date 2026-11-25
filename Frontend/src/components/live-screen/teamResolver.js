export const createTeamResolver = (teams = []) => {
  const byId = new Map();
  const byName = new Map();

  (Array.isArray(teams) ? teams : []).forEach((team) => {
    if (team?._id) byId.set(String(team._id), team);
    if (team?.teamName) byName.set(String(team.teamName).trim().toLowerCase(), team);
  });

  const resolveTeam = (teamRef) => {
    if (!teamRef) return null;
    if (typeof teamRef === 'object') {
      const id = teamRef._id ? String(teamRef._id) : null;
      if (id) {
        const found = byId.get(id);
        if (found) return found;
      }
      return teamRef;
    }
    const str = String(teamRef).trim();
    if (!str) return null;
    return byId.get(str) || byName.get(str.toLowerCase()) || null;
  };

  const getTeamFullName = (teamRef) => {
    if (!teamRef) return '';
    const match = resolveTeam(teamRef);
    if (match?.teamName) return match.teamName;
    if (typeof teamRef === 'object' && teamRef?.teamName) return teamRef.teamName;
    if (typeof teamRef === 'string') return teamRef;
    return '';
  };

  const getTeamShortName = (teamRef) => {
    if (!teamRef) return '';
    const match = resolveTeam(teamRef);
    if (match?.shortName) return match.shortName;
    if (match?.teamName) return match.teamName.slice(0, 3).toUpperCase();
    if (typeof teamRef === 'object') {
      return teamRef?.shortName || teamRef?.teamName?.slice(0, 3).toUpperCase() || '';
    }
    if (typeof teamRef === 'string') return teamRef.slice(0, 3).toUpperCase();
    return '';
  };

  const getTeamLogo = (teamRef) => {
    if (!teamRef) return '';
    const match = resolveTeam(teamRef);
    return (
      match?.logoUrl ||
      match?.logo ||
      (typeof teamRef === 'object' ? (teamRef?.logoUrl || teamRef?.logo || '') : '')
    );
  };

  return {
    teamsById: byId,
    teamsByName: byName,
    resolveTeam,
    getTeamFullName,
    getTeamShortName,
    getTeamLogo
  };
};
