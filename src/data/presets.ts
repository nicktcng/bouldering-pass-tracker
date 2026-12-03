import { AppData } from '../types';
import { addDaysISO, addMonthsISO, getTodayISO } from '../utils/date';

export interface GymPreset {
  gymName: string;
  branches: string[];
}

export const HK_GYM_PRESETS: GymPreset[] = [
  { gymName: 'Just Climb', branches: ['新蒲崗', '屯門', '石門'] },
  { gymName: 'Crux', branches: ['太子'] },
  { gymName: 'Player', branches: ['美孚'] },
  { gymName: 'Verm City', branches: ['鰂魚涌'] },
  { gymName: 'Attic V', branches: ['黃竹坑'] },
  { gymName: 'Campus Climbing', branches: ['荃灣'] },
  { gymName: 'Project Climbing', branches: ['觀塘'] },
];

export function createInitialData(): AppData {
  const today = getTodayISO();
  const pass1Id = 'preset-just-climb-10';
  const pass2Id = 'preset-verm-city-10';

  return {
    passes: [
      {
        id: pass1Id,
        gymName: 'Just Climb',
        passName: '10次套票',
        branches: ['新蒲崗', '屯門', '石門'],
        purchaseDate: addDaysISO(today, -35),
        expiryDate: addMonthsISO(addDaysISO(today, -35), 6),
        totalUses: 10,
        remainingUses: 7,
        purchasePrice: 1880,
        archived: false,
        createdAt: new Date(Date.now() - 35 * 86400000).toISOString(),
      },
      {
        id: pass2Id,
        gymName: 'Verm City',
        passName: '10次套票',
        branches: ['鰂魚涌'],
        purchaseDate: addDaysISO(today, -170),
        expiryDate: addDaysISO(today, 10), // < 14 days warning!
        totalUses: 10,
        remainingUses: 1, // < 2 uses warning!
        purchasePrice: 2100,
        archived: false,
        createdAt: new Date(Date.now() - 170 * 86400000).toISOString(),
      },
    ],
    logs: [
      {
        id: 'preset-log-1',
        passId: pass1Id,
        gymName: 'Just Climb',
        passName: '10次套票',
        branch: '新蒲崗',
        date: addDaysISO(today, -2),
        note: '新線開牆，V3-V4 好好玩',
        unitPrice: 188,
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
      {
        id: 'preset-log-2',
        passId: pass1Id,
        gymName: 'Just Climb',
        passName: '10次套票',
        branch: '石門',
        date: addDaysISO(today, -9),
        note: '放工快閃一粒鐘',
        unitPrice: 188,
        createdAt: new Date(Date.now() - 9 * 86400000).toISOString(),
      },
      {
        id: 'preset-log-3',
        passId: pass2Id,
        gymName: 'Verm City',
        passName: '10次套票',
        branch: '鰂魚涌',
        date: addDaysISO(today, -14),
        note: 'Top out 區練習',
        unitPrice: 210,
        createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
      },
    ],
    darkMode: false,
  };
}
