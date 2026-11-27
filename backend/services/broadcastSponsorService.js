const mongoose = require('mongoose');
const Tournament = require('../models/Tournament');
const { isSafeHttpUrl, sanitizeBroadcastSponsors } = require('../utils/broadcastStats');
const { broadcastError } = require('./broadcastService');

const MAX_SPONSORS = 20;

const addTournamentSponsor = async (tournamentId, { name, logoUrl, label = '', isActive = true, order } = {}) => {
  const cleanName = String(name || '').trim();
  const cleanLogo = String(logoUrl || '').trim();

  if (!cleanName) {
    throw broadcastError('INVALID_SPONSOR_NAME', 400, 'Sponsor name is required.');
  }
  if (!isSafeHttpUrl(cleanLogo)) {
    throw broadcastError('INVALID_SPONSOR_LOGO', 400, 'Valid sponsor logo URL is required.');
  }

  const tournament = await Tournament.findById(tournamentId).select('sponsors');
  if (!tournament) {
    throw broadcastError('TOURNAMENT_NOT_FOUND', 404, 'Tournament not found.');
  }
  if ((tournament.sponsors || []).length >= MAX_SPONSORS) {
    throw broadcastError('SPONSOR_LIMIT_REACHED', 400, `Maximum ${MAX_SPONSORS} sponsors allowed per tournament.`);
  }

  const nextOrder = Number.isFinite(Number(order)) ? Number(order) : tournament.sponsors.length;
  tournament.sponsors.push({
    name: cleanName.slice(0, 80),
    logoUrl: cleanLogo,
    label: String(label || '').trim().slice(0, 60),
    isActive: Boolean(isActive),
    order: nextOrder
  });
  await tournament.save();

  return sanitizeBroadcastSponsors(tournament.sponsors);
};

const updateTournamentSponsor = async (tournamentId, sponsorId, { name, logoUrl, label, isActive, order } = {}) => {
  if (!mongoose.Types.ObjectId.isValid(sponsorId)) {
    throw broadcastError('INVALID_SPONSOR_ID', 400, 'Invalid sponsor ID.');
  }

  const tournament = await Tournament.findById(tournamentId).select('sponsors');
  if (!tournament) {
    throw broadcastError('TOURNAMENT_NOT_FOUND', 404, 'Tournament not found.');
  }

  const sponsor = tournament.sponsors.id(sponsorId);
  if (!sponsor) {
    throw broadcastError('SPONSOR_NOT_FOUND', 404, 'Sponsor not found.');
  }

  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (!cleanName) throw broadcastError('INVALID_SPONSOR_NAME', 400, 'Sponsor name cannot be empty.');
    sponsor.name = cleanName.slice(0, 80);
  }
  if (logoUrl !== undefined) {
    const cleanLogo = String(logoUrl).trim();
    if (!isSafeHttpUrl(cleanLogo)) throw broadcastError('INVALID_SPONSOR_LOGO', 400, 'Valid sponsor logo URL is required.');
    sponsor.logoUrl = cleanLogo;
  }
  if (label !== undefined) sponsor.label = String(label || '').trim().slice(0, 60);
  if (isActive !== undefined) sponsor.isActive = Boolean(isActive);
  if (order !== undefined && Number.isFinite(Number(order))) sponsor.order = Number(order);

  await tournament.save();
  return sanitizeBroadcastSponsors(tournament.sponsors);
};

const removeTournamentSponsor = async (tournamentId, sponsorId) => {
  if (!mongoose.Types.ObjectId.isValid(sponsorId)) {
    throw broadcastError('INVALID_SPONSOR_ID', 400, 'Invalid sponsor ID.');
  }

  const tournament = await Tournament.findById(tournamentId).select('sponsors');
  if (!tournament) {
    throw broadcastError('TOURNAMENT_NOT_FOUND', 404, 'Tournament not found.');
  }

  const sponsor = tournament.sponsors.id(sponsorId);
  if (!sponsor) {
    throw broadcastError('SPONSOR_NOT_FOUND', 404, 'Sponsor not found.');
  }

  sponsor.deleteOne();
  await tournament.save();
  return sanitizeBroadcastSponsors(tournament.sponsors);
};

module.exports = {
  MAX_SPONSORS,
  addTournamentSponsor,
  updateTournamentSponsor,
  removeTournamentSponsor
};
