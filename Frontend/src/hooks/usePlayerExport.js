import { useCallback, useState } from 'react';
import { mapPlayersForExport } from '../utils/export/playerExportMapper';
import { exportPlayersToExcel } from '../utils/export/excelPlayerExporter';

const exporters = { excel: exportPlayersToExcel };

export function usePlayerExport({ players, filteredPlayers, teams, tournament }) {
  const [isExporting, setIsExporting] = useState(false);

  const exportPlayers = useCallback(({ scope, format = 'excel' }) => {
    const source = scope === 'filtered' ? filteredPlayers : players;
    if (!source.length) {
      window.alert(scope === 'filtered' ? 'मौजूदा फ़िल्टर में export करने के लिए कोई खिलाड़ी नहीं है।' : 'Export करने के लिए कोई खिलाड़ी नहीं है।');
      return false;
    }

    const exporter = exporters[format];
    if (!exporter) {
      window.alert('यह export format अभी उपलब्ध नहीं है।');
      return false;
    }

    setIsExporting(true);
    try {
      exporter({ ...mapPlayersForExport({ players: source, teams, tournament }), tournamentName: tournament?.name, scope });
      return true;
    } catch (error) {
      console.error('Player export failed:', error);
      window.alert('Player export नहीं हो पाया। कृपया दोबारा कोशिश करें।');
      return false;
    } finally {
      setIsExporting(false);
    }
  }, [filteredPlayers, players, teams, tournament]);

  return { exportPlayers, isExporting };
}
