const DASH = '-';

const textValue = (value) => {
  if (value === undefined || value === null || value === '') return DASH;
  if (Array.isArray(value)) return value.map(textValue).filter((item) => item !== DASH).join(', ') || DASH;
  if (typeof value === 'object') return value.url || value.secure_url || value.name || JSON.stringify(value);
  return String(value);
};

const getCustomFieldLabels = (players, tournament) => {
  const configured = (tournament?.customFields || [])
    .map((field) => field?.label || field?.name)
    .filter(Boolean);
  if (configured.length) return configured;

  return [...new Set(players.flatMap((player) => Object.keys(player?.customData || player?.customFields || {})))];
};

const photoDownloadUrl = (url, name) => {
  if (!url) return DASH;
  const filename = (String(name || 'player_photo').normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'player_photo');
  return url.includes('/upload/') ? url.replace('/upload/', `/upload/fl_attachment:${filename}/`) : url;
};

const teamNameFor = (soldTo, teamById) => {
  if (!soldTo) return DASH;
  if (typeof soldTo === 'object') return soldTo.teamName || soldTo.name || soldTo.shortName || DASH;
  return teamById.get(String(soldTo)) || DASH;
};

export function mapPlayersForExport({ players = [], teams = [], tournament = null }) {
  const customFields = getCustomFieldLabels(players, tournament);
  const headers = [
    'S.No', 'Player Name', 'Mobile', 'Email', 'City', 'Role', 'Base Price',
    'Approval Status', 'Auction Status', 'Sold To', 'Sold Price',
    ...customFields, 'View Photo', 'Download Photo'
  ];
  const teamById = new Map(teams.map((team) => [String(team._id || team.id), team.teamName || team.name || team.shortName || DASH]));

  const rows = players.map((player, index) => {
    const customData = player.customData || player.customFields || {};
    const photoUrl = player.photoUrl || player.photo || player.imageUrl || '';
    return [
      index + 1,
      textValue(player.name),
      textValue(player.mobile || player.phone || player.contactNumber),
      textValue(player.email),
      textValue(player.city),
      textValue(player.role),
      Number(player.basePrice || 0),
      textValue(player.approvalStatus),
      textValue(player.auctionStatus),
      teamNameFor(player.soldTo, teamById),
      player.soldTo ? Number(player.soldPrice || 0) : DASH,
      ...customFields.map((field) => textValue(customData[field])),
      photoUrl || DASH,
      photoDownloadUrl(photoUrl, player.name)
    ];
  });

  return { headers, rows };
}
