import { createHash } from 'crypto';

import { seatTemplateService } from './service';

const SEAT_TYPES = [
  ...['F', 'B', 'P', 'E'].flatMap(cabin => [1, 2, 3, 4].map(type => `${cabin}-${type}`)),
  ...Array.from({ length: 45 }, (_, i) => `E-${i + 5}`),
];

const FILL = '#e0e0e0';
const CROSS = '#888888';

const shapes = svg =>
  [...svg.matchAll(/<(path|rect|circle|ellipse|polygon|polyline|line)\b([^>]*?)\s*\/?>/g)].map(([, name, attrs]) => {
    const attr = key => [...attrs.matchAll(/\s([\w-]+)="([^"]*)"/g)].find(([, attrName]) => attrName === key)?.[2];
    return { name, fill: attr('fill'), stroke: attr('stroke'), strokeWidth: attr('stroke-width'), d: attr('d') };
  });

describe('seatTemplateService', () => {
  describe('getSeatIcon', () => {
    it('draws every seat type exactly as before', () => {
      const style = {
        fillColor: '#4071B9',
        strokeColor: 'rgb(237, 237, 237)',
        strokeWidth: 1,
        armrestColor: 'rgb(185,186,186)',
      };
      const output = SEAT_TYPES.map(type => seatTemplateService.getSeatIcon(type, style)).join('\n');

      expect(createHash('sha256').update(output).digest('hex')).toBe(
        'a030fefc1f17508e82fae3ef69ae5f2f137711b5e61d41a35c58347447648b10'
      );
    });
  });

  describe('getUnavailableSeatIcon', () => {
    it('returns nothing without a seat type', () => {
      expect(
        seatTemplateService.getUnavailableSeatIcon(undefined, { fillColor: FILL, crossColor: CROSS })
      ).toBeUndefined();
    });

    it.each(SEAT_TYPES)('draws seat type %s in one fill color with outlines in the cross color', type => {
      const svg = seatTemplateService.getUnavailableSeatIcon(type, { fillColor: FILL, crossColor: CROSS });

      expect(svg).toContain(`fill="${FILL}"`);
      expect(svg).not.toMatch(/fill="rgb\((169, 169, 169|184, 184, 184|235, 235, 235)\)"/);
      expect(svg).not.toContain('stroke="rgb(235, 235, 235)"');
      expect(svg).not.toContain('stroke-width="1.2"');
      expect(svg).not.toContain('jets-armrest-marker');

      shapes(svg).forEach(shape => {
        // only dark lines without a fill keep their own color
        if (shape.stroke === 'rgb(147, 147, 147)') {
          expect(shape.fill).toBe('none');
        }
        if (shape.fill === 'rgb(147, 147, 147)') {
          throw new Error(`grey part left in ${type}`);
        }
      });
    });

    it('keeps the shape of the seat', () => {
      SEAT_TYPES.forEach(type => {
        const regular = shapes(seatTemplateService.getSeatIcon(type, { fillColor: FILL }));
        const unavailable = shapes(
          seatTemplateService.getUnavailableSeatIcon(type, { fillColor: FILL, crossColor: CROSS })
        );

        expect(unavailable.map(shape => shape.d)).toEqual(regular.map(shape => shape.d));
      });
    });

    it('keeps white parts white', () => {
      const svg = seatTemplateService.getUnavailableSeatIcon('E-5', { fillColor: FILL, crossColor: CROSS });

      expect(svg).toContain('fill="rgb(255, 255, 255)"');
    });

    it('outlines the seat shell, which has no outline in the regular icon', () => {
      const regular = shapes(seatTemplateService.getSeatIcon('E-5', { fillColor: FILL }));
      const unavailable = shapes(
        seatTemplateService.getUnavailableSeatIcon('E-5', { fillColor: FILL, crossColor: CROSS })
      );
      const index = regular.findIndex(shape => shape.fill === 'rgb(235, 235, 235)' && shape.stroke === undefined);

      expect(index).toBeGreaterThan(-1);
      expect(unavailable[index]).toMatchObject({ fill: FILL, stroke: CROSS, strokeWidth: '1.5' });
    });

    it('draws armrests in the fill color with an outline', () => {
      const regular = shapes(seatTemplateService.getSeatIcon('F-2', { fillColor: FILL, armrestColor: 'armrest' }));
      const unavailable = shapes(
        seatTemplateService.getUnavailableSeatIcon('F-2', { fillColor: FILL, crossColor: CROSS })
      );
      const armrests = unavailable.filter((shape, i) => regular[i].fill === 'armrest');

      expect(armrests.length).toBeGreaterThan(0);
      armrests.forEach(armrest => expect(armrest).toMatchObject({ fill: FILL, stroke: CROSS, strokeWidth: '1.5' }));
    });

    it('draws the seat body with the cross color outline', () => {
      const [body] = shapes(seatTemplateService.getUnavailableSeatIcon('E-1', { fillColor: FILL, crossColor: CROSS }));

      expect(body).toMatchObject({ fill: FILL, stroke: CROSS, strokeWidth: '1.5' });
    });
  });
});
