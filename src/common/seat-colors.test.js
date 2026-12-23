import { ENTITY_STATUS_MAP, THEME_SEAT_AVAILABLE_COLOR } from './constants';
import { JetsDataHelper } from './data-helper';
import { JetsContentPreparer } from './data-preparer';
import { JetsSeatMapService } from '../components/SeatMap/service';

const API_COLOR = '#4071b9';
const CLASS_COLORS = { F: '#5b2da6', B: '#7040cc', P: '#2f74d0', E: '#27315f' };
const RANGES = [{ range: [7, 10], color: '#00ff00' }];

const mergeTheme = (theme = {}) =>
  JetsDataHelper.mergeColorThemeWithConstraints({ notAvailableSeatsColor: 'pink' }, theme);

const prepareSeat = ({ classCode = 'E', seat = {}, theme = {} } = {}) => {
  const preparer = new JetsContentPreparer();
  const row = { number: 1, classCode, name: '', seatType: 0 };
  const apiSeat = { letter: 'A', color: API_COLOR, ...seat };

  return preparer._prepareSeat(apiSeat, row, {}, { lang: 'EN', colorTheme: mergeTheme(theme) });
};

const createService = theme => new JetsSeatMapService({ colorTheme: mergeTheme(theme) });

const toContent = (...seats) => [{ rows: [{ seats }] }];

const getSeat = (content, number) => content[0].rows[0].seats.find(seat => seat.number === number);

describe('seat colors', () => {
  describe('JetsDataHelper.calculateSeatColorByClass', () => {
    it('should return the color of the cabin class', () => {
      expect(JetsDataHelper.calculateSeatColorByClass('B', CLASS_COLORS)).toBe('#7040cc');
    });

    it('should match the class code in any case', () => {
      expect(JetsDataHelper.calculateSeatColorByClass('f', CLASS_COLORS)).toBe('#5b2da6');
    });

    it('should return null for a class without a color', () => {
      expect(JetsDataHelper.calculateSeatColorByClass('B', { E: 'red' })).toBeNull();
    });

    it.each([
      [undefined, CLASS_COLORS],
      ['', CLASS_COLORS],
      [null, CLASS_COLORS],
      ['E', undefined],
      ['E', null],
    ])('should return null for class code %p and colors %p', (classCode, colors) => {
      expect(JetsDataHelper.calculateSeatColorByClass(classCode, colors)).toBeNull();
    });
  });

  describe('customSeatColorClasses in mergeColorThemeWithConstraints', () => {
    it('should be an empty object when it is not set', () => {
      expect(mergeTheme().customSeatColorClasses).toEqual({});
    });

    it.each([['red'], [['red']], [42], [null]])('should be an empty object for the value %p', value => {
      expect(mergeTheme({ customSeatColorClasses: value }).customSeatColorClasses).toEqual({});
    });

    it('should keep only valid colors and upper-case the class codes', () => {
      const theme = mergeTheme({ customSeatColorClasses: { f: 'red', B: 'not-a-color', P: '', E: 12, A: '#123456' } });

      expect(theme.customSeatColorClasses).toEqual({ F: 'red', A: '#123456' });
    });
  });

  describe('prepared seat color', () => {
    it('should keep the seat color from the API without customSeatColorClasses', () => {
      const seat = prepareSeat();

      expect(seat.color).toBe(API_COLOR);
      expect(seat.originalColor).toBe(API_COLOR);
    });

    it('should keep the score color without customSeatColorClasses', () => {
      const seat = prepareSeat({ seat: { score: 8 }, theme: { customSeatColorRanges: RANGES } });

      expect(seat.color).toBe('#00ff00');
    });

    it('should use the color of the cabin class over the seat color from the API', () => {
      const seat = prepareSeat({ classCode: 'B', theme: { customSeatColorClasses: CLASS_COLORS } });

      expect(seat.color).toBe('#7040cc');
      expect(seat.originalColor).toBe('#7040cc');
    });

    it('should use the class color when the seat has no color from the API', () => {
      const seat = prepareSeat({
        classCode: 'P',
        seat: { color: undefined },
        theme: { customSeatColorClasses: CLASS_COLORS },
      });

      expect(seat.color).toBe('#2f74d0');
    });

    it('should keep the seat color from the API for a class without a color', () => {
      const seat = prepareSeat({ classCode: 'F', theme: { customSeatColorClasses: { E: 'red' } } });

      expect(seat.color).toBe(API_COLOR);
    });

    it('should keep the seat color from the API when the class color is not valid', () => {
      const seat = prepareSeat({ classCode: 'E', theme: { customSeatColorClasses: { E: 'not-a-color' } } });

      expect(seat.color).toBe(API_COLOR);
    });

    it('should use the score color over the class color', () => {
      const seat = prepareSeat({
        seat: { score: 8 },
        theme: { customSeatColorRanges: RANGES, customSeatColorClasses: CLASS_COLORS },
      });

      expect(seat.color).toBe('#00ff00');
    });

    it('should use the class color when no score range matches', () => {
      const seat = prepareSeat({
        seat: { score: 3 },
        theme: { customSeatColorRanges: RANGES, customSeatColorClasses: CLASS_COLORS },
      });

      expect(seat.color).toBe('#27315f');
    });
  });

  describe('class color with availability and passengers', () => {
    const theme = { customSeatColorClasses: CLASS_COLORS };
    const seatA = () => prepareSeat({ classCode: 'B', seat: { letter: 'A' }, theme });
    const seatB = () => prepareSeat({ classCode: 'B', seat: { letter: 'B' }, theme });

    it('should use the own availability color over the class color', () => {
      const content = createService(theme).setAvailabilityHandler(toContent(seatA()), [{ label: '1A', color: 'red' }]);

      expect(getSeat(content, '1A').color).toBe('red');
    });

    it('should use the wildcard color over the class color', () => {
      const content = createService(theme).setAvailabilityHandler(toContent(seatA()), [{ label: '*', color: 'red' }]);

      expect(getSeat(content, '1A').color).toBe('red');
    });

    it('should keep the class color for a seat available through a wildcard without color', () => {
      const content = createService(theme).setAvailabilityHandler(toContent(seatA()), [{ label: '*' }]);

      expect(getSeat(content, '1A').status).toBe(ENTITY_STATUS_MAP.available);
      expect(getSeat(content, '1A').color).toBe('#7040cc');
    });

    it('should keep the class color when the own availability color is not valid', () => {
      const content = createService(theme).setAvailabilityHandler(toContent(seatA()), [
        { label: '1A', color: 'not-a-color' },
      ]);

      expect(getSeat(content, '1A').color).toBe('#7040cc');
    });

    it('should use notAvailableSeatsColor over the class color for a seat that is not available', () => {
      const content = createService(theme).setAvailabilityHandler(toContent(seatA(), seatB()), [{ label: '1B' }]);

      expect(getSeat(content, '1A').status).toBe(ENTITY_STATUS_MAP.unavailable);
      expect(getSeat(content, '1A').color).toBe('pink');
      expect(getSeat(content, '1B').color).toBe('#7040cc');
    });

    it('should keep the class color for a selected seat', () => {
      const service = createService(theme);
      const available = service.setAvailabilityHandler(toContent(seatA()), [{ label: '*' }]);
      const content = service.setPassengersHandler(available, [{ id: '1', seat: { seatLabel: '1A' } }]);

      expect(getSeat(content, '1A').status).toBe(ENTITY_STATUS_MAP.selected);
      expect(getSeat(content, '1A').color).toBe('#7040cc');
    });
  });

  describe('default seat color', () => {
    const noColor = { color: undefined };

    it('should be #4CAF50', () => {
      expect(THEME_SEAT_AVAILABLE_COLOR).toBe('#4CAF50');
    });

    it.each([[undefined], [null], ['']])('should use the default color when the API color is %p', color => {
      const seat = prepareSeat({ seat: { color } });

      expect(seat.color).toBe('#4CAF50');
      expect(seat.originalColor).toBe('#4CAF50');
    });

    it('should keep the seat color from the API', () => {
      expect(prepareSeat().color).toBe(API_COLOR);
    });

    it('should keep the score color', () => {
      const seat = prepareSeat({ seat: { ...noColor, score: 8 }, theme: { customSeatColorRanges: RANGES } });

      expect(seat.color).toBe('#00ff00');
    });

    it('should keep the class color', () => {
      const seat = prepareSeat({ classCode: 'B', seat: noColor, theme: { customSeatColorClasses: CLASS_COLORS } });

      expect(seat.color).toBe('#7040cc');
    });

    it('should use the default color when no score range and no class color match', () => {
      const seat = prepareSeat({
        classCode: 'F',
        seat: { ...noColor, score: 3 },
        theme: { customSeatColorRanges: RANGES, customSeatColorClasses: { E: 'red' } },
      });

      expect(seat.color).toBe('#4CAF50');
    });

    it('should use the availability colors over the default color', () => {
      const seatA = prepareSeat({ seat: { ...noColor, letter: 'A' } });
      const seatB = prepareSeat({ seat: { ...noColor, letter: 'B' } });
      const content = createService().setAvailabilityHandler(toContent(seatA, seatB), [
        { label: '*', color: 'blue' },
        { label: '1B', color: 'red' },
      ]);

      expect(getSeat(content, '1A').color).toBe('blue');
      expect(getSeat(content, '1B').color).toBe('red');
    });

    it('should keep the default color for a seat available through a wildcard without color', () => {
      const content = createService().setAvailabilityHandler(toContent(prepareSeat({ seat: noColor })), [
        { label: '*' },
      ]);

      expect(getSeat(content, '1A').color).toBe('#4CAF50');
    });

    it('should use notAvailableSeatsColor for a seat that is not available', () => {
      const seatA = prepareSeat({ seat: { ...noColor, letter: 'A' } });
      const seatB = prepareSeat({ seat: { ...noColor, letter: 'B' } });
      const content = createService().setAvailabilityHandler(toContent(seatA, seatB), [{ label: '1B' }]);

      expect(getSeat(content, '1A').color).toBe('pink');
      expect(getSeat(content, '1B').color).toBe('#4CAF50');
    });

    it('should keep the default color for a selected seat', () => {
      const service = createService();
      const available = service.setAvailabilityHandler(toContent(prepareSeat({ seat: noColor })), [{ label: '*' }]);
      const content = service.setPassengersHandler(available, [{ id: '1', seat: { seatLabel: '1A' } }]);

      expect(getSeat(content, '1A').status).toBe(ENTITY_STATUS_MAP.selected);
      expect(getSeat(content, '1A').color).toBe('#4CAF50');
    });
  });
});
