import type { GameState } from '../core/types';
import { empireTotals } from './economy';
import type { CityData } from '../core/types';

export interface AchievementContext {
  state: GameState;
  totals: ReturnType<typeof empireTotals>;
  bestSatisfaction: number;
  bestEfficiency: number;
  infrastructureLevels: number;
  maxCityLines: number;
  researchCategoriesComplete: number;
}

export interface AchievementDef {
  id: string;
  icon: string;
  name: { ru: string; en: string };
  desc: { ru: string; en: string };
  check: (c: AchievementContext) => boolean;
}

const A = (id: string, icon: string, ru: string, en: string, dru: string, den: string, check: (c: AchievementContext) => boolean): AchievementDef =>
  ({ id, icon, name: { ru, en }, desc: { ru: dru, en: den }, check });

export const ACHIEVEMENTS: AchievementDef[] = [
  A('station-1', 'pin', 'Первая станция', 'First station', 'Купите первую станцию.', 'Buy your first station.', c => c.totals.stations >= 1),
  A('station-5', 'pin', 'Пять станций', 'Five stations', 'Пять станций в вашей сети.', 'Five stations in your network.', c => c.totals.stations >= 5),
  A('station-10', 'pin', 'Десять станций', 'Ten stations', 'Десять станций в вашей сети.', 'Ten stations in your network.', c => c.totals.stations >= 10),
  A('station-25', 'pin', 'Четверть сотни', 'Twenty-five stations', 'Двадцать пять станций.', 'Twenty-five stations.', c => c.totals.stations >= 25),
  A('station-50', 'pin', 'Полсотни', 'Fifty stations', 'Пятьдесят станций.', 'Fifty stations.', c => c.totals.stations >= 50),
  A('station-100', 'pin', 'Сто станций', 'One hundred stations', 'Сто станций под управлением.', 'One hundred stations under management.', c => c.totals.stations >= 100),
  A('station-250', 'pin', 'Крупная сеть', 'Major network', 'Двести пятьдесят станций.', 'Two hundred and fifty stations.', c => c.totals.stations >= 250),
  A('station-500', 'pin', 'Мегаполис', 'Megacity', 'Пятьсот станций.', 'Five hundred stations.', c => c.totals.stations >= 500),
  A('line-1', 'route', 'Первая линия', 'First line', 'Создайте первую линию.', 'Create your first line.', c => c.totals.lines >= 1),
  A('line-5', 'route', 'Пять линий', 'Five lines', 'Пять действующих линий.', 'Five operating lines.', c => c.totals.lines >= 5),
  A('line-10', 'route', 'Десять линий', 'Ten lines', 'Десять действующих линий.', 'Ten operating lines.', c => c.totals.lines >= 10),
  A('line-25', 'route', 'Сеть города', 'City network', 'Двадцать пять линий.', 'Twenty-five lines.', c => c.totals.lines >= 25),
  A('train-1', 'train', 'Первый поезд', 'First train', 'Купите первый поезд.', 'Buy your first train.', c => c.totals.trains >= 1),
  A('train-10', 'train', 'Депо работает', 'Depot online', 'Десять поездов.', 'Ten trains.', c => c.totals.trains >= 10),
  A('train-50', 'train', 'Большой парк', 'Large fleet', 'Пятьдесят поездов.', 'Fifty trains.', c => c.totals.trains >= 50),
  A('train-100', 'train', 'Промышленный масштаб', 'Industrial scale', 'Сто поездов.', 'One hundred trains.', c => c.totals.trains >= 100),
  A('city-2', 'globe', 'Второй город', 'Second city', 'Откройте второй город.', 'Unlock a second city.', c => c.totals.cities >= 2),
  A('city-3', 'globe', 'Три города', 'Three cities', 'Три города в империи.', 'Three cities in the empire.', c => c.totals.cities >= 3),
  A('city-5', 'globe', 'Пять городов', 'Five cities', 'Пять городов в империи.', 'Five cities in the empire.', c => c.totals.cities >= 5),
  A('city-10', 'globe', 'Мировая сеть', 'World network', 'Десять городов.', 'Ten cities.', c => c.totals.cities >= 10),
  A('attr-1', 'landmark', 'Первый памятник', 'First landmark', 'Купите первую достопримечательность.', 'Buy your first attraction.', c => c.totals.attractions >= 1),
  A('attr-10', 'landmark', 'Туристический кластер', 'Tourism cluster', 'Десять достопримечательностей.', 'Ten attractions.', c => c.totals.attractions >= 10),
  A('attr-25', 'landmark', 'Культурная столица', 'Cultural capital', 'Двадцать пять достопримечательностей.', 'Twenty-five attractions.', c => c.totals.attractions >= 25),
  A('attr-50', 'landmark', 'Империя туризма', 'Tourism empire', 'Пятьдесят достопримечательностей.', 'Fifty attractions.', c => c.totals.attractions >= 50),
  A('res-10', 'flask', 'Исследователь', 'Researcher', 'Десять уровней исследований.', 'Ten research levels.', c => c.totals.researchLevels >= 10),
  A('res-50', 'flask', 'Лаборатория', 'Laboratory', 'Пятьдесят уровней исследований.', 'Fifty research levels.', c => c.totals.researchLevels >= 50),
  A('res-150', 'flask', 'Институт', 'Institute', 'Сто пятьдесят уровней исследований.', 'One hundred and fifty research levels.', c => c.totals.researchLevels >= 150),
  A('res-300', 'flask', 'Технологический лидер', 'Technology leader', 'Триста уровней исследований.', 'Three hundred research levels.', c => c.totals.researchLevels >= 300),
  A('res-600', 'flask', 'Эпоха автоматизации', 'Automation era', 'Шестьсот уровней исследований.', 'Six hundred research levels.', c => c.totals.researchLevels >= 600),
  A('res-cat', 'flask', 'Полный цикл', 'Full cycle', 'Изучите все технологии одной категории.', 'Research every technology in one category.', c => c.researchCategoriesComplete >= 1),
  A('rev-100k', 'coins', 'Первые сто тысяч', 'First hundred thousand', 'Заработайте 100 000 ₡.', 'Earn 100,000 credits.', c => c.totals.revenue >= 100000),
  A('rev-1m', 'coins', 'Миллион', 'Million', 'Заработайте 1 000 000 ₡.', 'Earn 1,000,000 credits.', c => c.totals.revenue >= 1000000),
  A('rev-10m', 'coins', 'Десять миллионов', 'Ten million', 'Заработайте 10 000 000 ₡.', 'Earn 10,000,000 credits.', c => c.totals.revenue >= 10000000),
  A('rev-100m', 'coins', 'Сто миллионов', 'Hundred million', 'Заработайте 100 000 000 ₡.', 'Earn 100,000,000 credits.', c => c.totals.revenue >= 100000000),
  A('pax-100k', 'users', 'Сто тысяч пассажиров', '100k passengers', 'Перевезите 100 000 пассажиров.', 'Carry 100,000 passengers.', c => c.totals.passengers >= 100000),
  A('pax-1m', 'users', 'Миллион пассажиров', 'One million passengers', 'Перевезите 1 000 000 пассажиров.', 'Carry 1,000,000 passengers.', c => c.totals.passengers >= 1000000),
  A('pax-10m', 'users', 'Десять миллионов', 'Ten million passengers', 'Перевезите 10 000 000 пассажиров.', 'Carry 10,000,000 passengers.', c => c.totals.passengers >= 10000000),
  A('pax-100m', 'users', 'Сто миллионов', 'Hundred million passengers', 'Перевезите 100 000 000 пассажиров.', 'Carry 100,000,000 passengers.', c => c.totals.passengers >= 100000000),
  A('cash-1m', 'wallet', 'Резервный фонд', 'Reserve fund', 'Накопите 1 000 000 ₡.', 'Hold 1,000,000 credits.', c => c.totals.money >= 1000000),
  A('cash-10m', 'wallet', 'Финансовая мощь', 'Financial power', 'Накопите 10 000 000 ₡.', 'Hold 10,000,000 credits.', c => c.totals.money >= 10000000),
  A('satisfaction-80', 'smile', 'Пассажиры довольны', 'Passengers satisfied', 'Средняя удовлетворённость 80%.', 'Average satisfaction of 80%.', c => c.bestSatisfaction >= 80),
  A('satisfaction-90', 'smile', 'Сервис высшего класса', 'World-class service', 'Средняя удовлетворённость 90%.', 'Average satisfaction of 90%.', c => c.bestSatisfaction >= 90),
  A('efficiency-90', 'gauge', 'Точная работа', 'Precise operations', 'Эффективность сети 90%.', 'Network efficiency of 90%.', c => c.bestEfficiency >= 90),
  A('infra-50', 'wrench', 'Инфраструктура', 'Infrastructure', 'Пятьдесят уровней инфраструктуры.', 'Fifty infrastructure levels.', c => c.infrastructureLevels >= 50),
  A('infra-150', 'wrench', 'Инженерная школа', 'Engineering school', 'Сто пятьдесят уровней инфраструктуры.', 'One hundred and fifty infrastructure levels.', c => c.infrastructureLevels >= 150),
  A('city-lines-10', 'route', 'Городской хаб', 'Urban hub', 'Десять линий в одном городе.', 'Ten lines in one city.', c => c.maxCityLines >= 10),
];

export function achievementContext(state: GameState, cities: Map<string, CityData>): AchievementContext {
  const totals = empireTotals(state, cities);
  let infrastructureLevels = 0;
  let maxCityLines = 0;
  for (const cs of Object.values(state.cities)) {
    if (!cs.unlocked) continue;
    infrastructureLevels += Object.values(cs.infrastructure).reduce((a, b) => a + b, 0);
    maxCityLines = Math.max(maxCityLines, cs.lines.length);
  }
  let researchCategoriesComplete = 0;
  const byCat = new Map<string, { have: number; total: number }>();
  for (const id of Object.keys(state.research)) {
    const cat = id.split('-')[0];
    if (!byCat.has(cat)) byCat.set(cat, { have: 0, total: 8 });
    byCat.get(cat)!.have++;
  }
  for (const v of byCat.values()) if (v.have >= v.total) researchCategoriesComplete++;
  return {
    state, totals, infrastructureLevels, maxCityLines, researchCategoriesComplete,
    bestSatisfaction: state.global.bestSatisfaction || 0,
    bestEfficiency: state.global.bestEfficiency || 0,
  };
}
