import { readFileSync } from 'fs';
import { join } from 'path';
import { render, screen } from '@testing-library/react';
import DOMPurify from 'dompurify';

import { MockJetsContextProvider } from '../../__mocks__/MockJetsContext';

import {
  seatDataFirst,
  seatDataBusiness,
  seatDataPremium,
  seatDataEconomy,
  seatDataAisle,
  seatDataEmpty,
  seatDataIndex,
} from './__fixtures__';
import { THEME_SEAT_LABEL_COLOR } from '../../common/constants';
import { CONFIG_MOCK } from '../Demo/constants';
import { JetsSeat, seatTemplateService } from './index';

const setup = ({ data = {}, config = {}, params = {} } = {}) => ({
  ...render(
    <MockJetsContextProvider config={config} params={params}>
      <JetsSeat data={data} />
    </MockJetsContextProvider>
  ),
});

describe('JetsSeat', () => {
  describe('when any seat type is rendered', () => {
    it('should add the correct classes when available', () => {
      setup({ data: seatDataFirst() });

      const wrapper = screen.getByTestId('jets-seat');

      // jets-seat twice due to component naming and seatType data
      expect(wrapper).toHaveClass('jets-seat jets-seat jets-available');
    });

    it('should add the correct classes when unavailable', () => {
      setup({
        data: seatDataFirst({
          status: 'unavailable',
        }),
      });

      const wrapper = screen.getByTestId('jets-seat');

      // jets-seat twice due to component naming and seatType data
      expect(wrapper).toHaveClass('jets-seat jets-seat jets-unavailable');
    });

    it('should add the correct classes when selected', () => {
      setup({
        data: seatDataFirst({
          status: 'selected',
        }),
      });

      const wrapper = screen.getByTestId('jets-seat');

      // jets-seat twice due to component naming and seatType data
      expect(wrapper).toHaveClass('jets-seat jets-seat jets-selected');
    });

    it('should display the seat number with correct classes', () => {
      setup({ data: seatDataFirst() });

      const seatNumber = screen.getByText(/1A/);

      expect(seatNumber).toBeInTheDocument();
      expect(seatNumber).toHaveClass('jets-seat-number ST-23');
    });

    it('should apply the correct class based on seatIconType', () => {
      setup({
        data: seatDataFirst({
          seatIconType: '99',
        }),
      });

      expect(screen.getByText(/1A/)).toHaveClass('ST-99');
    });

    describe('seat number color', () => {
      const labelColorOf = element => element.style.getPropertyValue('--jets-seat-label-color');

      it('should pass seatLabelColor to the seat number of an available seat', () => {
        setup({ config: { colorTheme: { seatLabelColor: '#000000' } }, data: seatDataFirst() });

        expect(labelColorOf(screen.getByText(/1A/))).toBe('#000000');
      });

      it('should pass seatLabelColor to the seat number of a selected seat', () => {
        setup({
          config: { colorTheme: { seatLabelColor: '#000000' } },
          data: seatDataFirst({ status: 'selected' }),
        });

        expect(labelColorOf(screen.getByText(/1A/))).toBe('#000000');
      });

      it('should keep the seat number white with the default theme color', () => {
        expect(THEME_SEAT_LABEL_COLOR).toBe('rgb(255,255,255)');

        setup({ config: { colorTheme: { seatLabelColor: THEME_SEAT_LABEL_COLOR } }, data: seatDataFirst() });

        expect(labelColorOf(screen.getByText(/1A/))).toBe('rgb(255,255,255)');
      });

      it('should let a host page rule on .jets-seat-number override the color', () => {
        const hostStyle = document.createElement('style');
        hostStyle.textContent = '.jets-seat-number { color: rgb(1, 2, 3); }';
        document.head.appendChild(hostStyle);

        setup({ config: { colorTheme: { seatLabelColor: '#000000' } }, data: seatDataFirst() });
        const seatNumber = screen.getByText(/1A/);

        expect(seatNumber.style.color).toBe('');
        expect(window.getComputedStyle(seatNumber).color).toBe('rgb(1, 2, 3)');

        hostStyle.remove();
      });
    });

    it('should render with the correct offset', () => {
      setup({ data: seatDataFirst() });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveStyle({
        top: '0',
        left: '0',
      });
    });

    it('should render with the correct offset (non-zero values)', () => {
      setup({
        data: seatDataFirst({
          leftOffset: 125,
          topOffset: 4378,
        }),
      });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveStyle({
        top: '4378px',
        left: '125px',
      });
    });

    it('should render supplied theme overrides', () => {
      const { container } = setup({
        config: {
          colorTheme: {
            defaultPassengerBadgeColor: 'rgb(0, 0, 0)',
            seatArmrestColor: 'cornflowerblue',
            seatStrokeColor: 'rgb(0, 0, 0)',
            seatStrokeWidth: 100,
          },
        },
        data: seatDataFirst({
          seatType: 'F-2',
        }),
      });

      const seatSVGPath = container.querySelector('.jets-seat-svg path:first-of-type');

      // seatStrokeColor
      expect(seatSVGPath).toHaveAttribute('stroke', 'rgb(0, 0, 0)');
      // seatStrokeWidth
      expect(seatSVGPath).toHaveAttribute('stroke-width', '100');

      const seatSVGRect = container.querySelector('.jets-seat-svg rect:first-of-type');

      // seatArmrestColor
      expect(seatSVGRect).toHaveAttribute('fill', 'cornflowerblue');
    });
  });

  describe('when a first class seat is rendered', () => {
    it('should render the seat', () => {
      setup({ data: seatDataFirst() });

      expect(screen.getByText(/1A/)).toBeInTheDocument();
    });

    it('should apply the correct class for ne rotation', () => {
      setup({
        data: seatDataFirst({
          rotation: 'ne',
        }),
      });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveClass('jets-seat-r-ne');
    });

    it('should apply the correct class for sw rotation', () => {
      setup({
        data: seatDataFirst({
          rotation: 'sw',
        }),
      });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveClass('jets-seat-r-sw');
    });

    it('should render with the correct dimensions', () => {
      setup({ data: seatDataFirst() });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveStyle({
        width: '200px',
        height: '400px',
      });
    });
  });

  describe('when a business class seat is rendered', () => {
    it('should apply the correct class for ne rotation', () => {
      setup({
        data: seatDataBusiness({
          rotation: 'ne',
        }),
      });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveClass('jets-seat-r-ne');
    });

    it('should apply the correct class for sw rotation', () => {
      setup({
        data: seatDataBusiness({
          rotation: 'sw',
        }),
      });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveClass('jets-seat-r-sw');
    });

    it('should render with the correct dimensions', () => {
      setup({ data: seatDataBusiness() });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveStyle({
        width: '185px',
        height: '175px',
      });
    });
  });

  describe('when a premium economy class seat is rendered', () => {
    it('should render with the correct dimensions', () => {
      setup({ data: seatDataPremium() });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveStyle({
        width: '120px',
        height: '150px',
      });
    });
  });

  describe('when an economy class seat is rendered', () => {
    it('should render with the correct dimensions', () => {
      setup({ data: seatDataEconomy() });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveStyle({
        width: '100px',
        height: '100px',
      });
    });
  });

  describe('when no seat is rendered', () => {
    // using the escape hatch as there is no other content to grab the rendered elements

    it('should render an aisle tile', () => {
      setup({ data: seatDataAisle() });
      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toBeInTheDocument();
      expect(wrapper).toHaveClass('jets-seat jets-aisle');
    });

    it('should apply the correct styles when in horizontal mode', () => {
      setup({
        config: {
          horizontal: true,
        },
        data: seatDataAisle(),
      });

      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toHaveStyle({
        transform: 'rotate(180deg)',
      });
    });

    it('should render an empty tile', () => {
      setup({ data: seatDataEmpty() });
      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toBeInTheDocument();
      expect(wrapper).toHaveClass('jets-seat jets-empty');
    });

    it('should render an index tile', () => {
      setup({ data: seatDataIndex() });
      const wrapper = screen.getByTestId('jets-seat');

      expect(wrapper).toBeInTheDocument();
      expect(wrapper).toHaveClass('jets-seat jets-index');
    });

    it('should render supplied theme overrides (index)', () => {
      setup({
        config: {
          colorTheme: {
            seatLabelColor: '#ff0000',
          },
        },
        data: seatDataIndex(),
      });

      const wrapper = screen.getByTestId('jets-seat-index');

      // seatLabelColor
      expect(wrapper).toHaveStyle({
        color: '#ff0000',
      });
    });
  });

  describe('when visibleSeatPriceLabels config is enabled', () => {
    it('should render the price when all data is supplied', () => {
      setup({
        config: { visibleSeatPriceLabels: true },
        data: seatDataFirst({
          priceValue: 100,
          currency: '$',
          price: 100,
        }),
      });

      expect(screen.getByText(/\$/)).toBeInTheDocument();
      expect(screen.getByText(/100/)).toBeInTheDocument();
    });

    it('should render a fallback label if currency is missing', () => {
      setup({
        config: { visibleSeatPriceLabels: true },
        data: seatDataFirst({
          priceValue: 100,
          price: 100,
        }),
      });

      expect(screen.getByText(/\*/)).toBeInTheDocument();
      expect(screen.getByText(/100/)).toBeInTheDocument();
    });

    it('should not render the price when price is missing', () => {
      setup({
        config: { visibleSeatPriceLabels: true },
        data: seatDataFirst({
          priceValue: 100,
          currency: '$',
        }),
      });

      expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
      expect(screen.queryByText(/100/)).not.toBeInTheDocument();
    });
  });

  describe('when passenger information is passed', () => {
    it('should render the passenger badge', () => {
      setup({
        data: seatDataFirst({
          passenger: {
            abbr: 'DS',
            passengerLabel: 'Dave Smith',
          },
          size: {
            width: 100,
            height: 100,
          },
        }),
      });

      expect(screen.getByText(/DS/)).toBeInTheDocument();
    });

    it('should render the passenger badge with a default content when no abbr is available', () => {
      setup({
        data: seatDataFirst({
          passenger: {
            passengerLabel: 'Dave Smith',
          },
        }),
      });

      expect(screen.getByText(/P/)).toBeInTheDocument();
    });

    it('should render the passenger badge with a custom colour', () => {
      setup({
        data: seatDataFirst({
          passenger: {
            abbr: 'DS',
            passengerColor: 'hotpink',
            passengerLabel: 'Dave Smith',
          },
        }),
      });

      expect(screen.getByText(/DS/).closest('.jets-seat-passenger')).toHaveStyle({
        backgroundColor: 'hotpink',
      });
    });

    it('should apply the correct styles in horizontal mode', () => {
      setup({
        config: {
          horizontal: true,
        },
        data: seatDataFirst({
          passenger: {
            abbr: 'DS',
            passengerLabel: 'Dave Smith',
          },
        }),
      });

      expect(screen.getByText(/DS/)).toHaveStyle({
        transform: 'rotate(180deg)',
      });
    });

    it('should apply the correct styles in horizontal and rtl mode', () => {
      setup({
        config: {
          isHorizontal: true,
          rightToLeft: true,
        },
        data: seatDataFirst({
          passenger: {
            abbr: 'DS',
            passengerLabel: 'Dave Smith',
          },
        }),
      });

      expect(screen.getByText(/DS/)).not.toHaveStyle({
        transform: 'rotate(180deg)',
      });
    });

    it('should apply the correct styles in horizontal and rtl mode', () => {
      setup({
        config: {
          isHorizontal: true,
          rightToLeft: true,
        },
        data: seatDataFirst({
          passenger: {
            abbr: 'DS',
            passengerLabel: 'Dave Smith',
          },
        }),
      });

      expect(screen.getByText(/DS/)).not.toHaveStyle({
        transform: 'rotate(180deg)',
      });
    });
  });
  describe('when colorTheme.seatUnavailableCrossColor is set', () => {
    const CROSS = 'rgb(136, 136, 136)';
    const NOT_AVAILABLE = 'rgb(224, 224, 224)';
    const crossConfig = (config = {}) => ({
      ...config,
      colorTheme: { seatUnavailableCrossColor: CROSS, notAvailableSeatsColor: NOT_AVAILABLE, ...config.colorTheme },
    });
    const unavailableSeat = (overrides = {}) =>
      seatDataEconomy({ status: 'unavailable', color: NOT_AVAILABLE, number: '30C', ...overrides });

    it('draws a cross in that color on an unavailable seat', () => {
      setup({ config: crossConfig(), data: unavailableSeat() });

      const cross = screen.getByTestId('jets-seat-cross');

      expect(cross).toHaveClass('jets-seat-cross', `ST-${unavailableSeat().seatIconType}`);
      expect(cross).toHaveAttribute('aria-hidden', 'true');
      expect(cross).toHaveStyle({ color: CROSS });
      expect(cross.querySelectorAll('line')).toHaveLength(2);
    });

    it('hides the seat number from view but keeps it for screen readers', () => {
      setup({ config: crossConfig(), data: unavailableSeat() });

      const number = screen.getByText('30C');

      expect(number).toHaveClass('jets-seat-number', 'jets-visually-hidden');
      expect(screen.getByTestId('jets-seat')).toHaveTextContent('30C');
    });

    it('keeps the number and "unavailable" in the accessible name of the seat', () => {
      render(
        <MockJetsContextProvider config={crossConfig()} wcagFlags={{ gridSemantics: true }}>
          <JetsSeat data={unavailableSeat()} />
        </MockJetsContextProvider>
      );

      const seat = screen.getByTestId('jets-seat');

      expect(seat.getAttribute('aria-label')).toMatch(/30C/);
      expect(seat.getAttribute('aria-label')).toMatch(/unavailable/i);
      expect(seat).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByTestId('jets-seat-cross')).toHaveAttribute('aria-hidden', 'true');
    });

    it('draws the seat icon in one color with outlines in the cross color', () => {
      const data = unavailableSeat();
      const { container } = setup({ config: crossConfig(), data });

      const expected = seatTemplateService.getUnavailableSeatIcon(data.seatType, {
        fillColor: NOT_AVAILABLE,
        crossColor: CROSS,
      });
      const holder = document.createElement('div');
      holder.innerHTML = DOMPurify.sanitize(expected);

      expect(container.querySelector('.jets-seat-svg').innerHTML).toBe(holder.innerHTML);
      expect(container.querySelector('.jets-seat-svg').innerHTML).not.toContain('rgb(235, 235, 235)');
    });

    it.each(['n', 'nw', 'nw45', 'ne', 'ne45', 's', 'se', 'sw'])('draws the cross on a turned seat (%s)', rotation => {
      setup({ config: crossConfig(), data: unavailableSeat({ rotation }) });

      expect(screen.getByTestId('jets-seat')).toHaveClass(`jets-seat-r-${rotation}`);
      expect(screen.getByTestId('jets-seat-cross')).toBeInTheDocument();
    });

    it('turns the cross back on turned seats like the seat number', () => {
      const css = readFileSync(join(__dirname, 'JetsSeat.css'), 'utf8');
      const rotations = [...css.matchAll(/\.jets-seat-r-([a-z0-9]+) > \.jets-seat-number/g)].map(match => match[1]);

      expect(rotations).toHaveLength(7);
      rotations.forEach(rotation => {
        expect(css).toContain(
          `.jets-seat-r-${rotation} > .jets-seat-number,\n.jets-seat-r-${rotation} > .jets-seat-cross,`
        );
      });
    });

    it('draws the cross in the horizontal view', () => {
      setup({ config: crossConfig({ horizontal: true }), data: unavailableSeat() });

      expect(screen.getByTestId('jets-seat-cross')).toBeInTheDocument();
      expect(screen.getByText('30C')).toHaveClass('jets-visually-hidden');
    });

    it.each(['available', 'selected'])('does not change a %s seat', status => {
      const data = seatDataEconomy({ status, number: '30C' });
      const withCross = setup({ config: crossConfig(), data });
      const withCrossHtml = withCross.container.innerHTML;
      withCross.unmount();

      const { container } = setup({ config: { colorTheme: { notAvailableSeatsColor: NOT_AVAILABLE } }, data });

      expect(screen.queryByTestId('jets-seat-cross')).not.toBeInTheDocument();
      expect(container.innerHTML).toBe(withCrossHtml);
    });

    it('does not draw a cross on an aisle', () => {
      setup({ config: crossConfig(), data: seatDataAisle({ status: 'unavailable' }) });

      expect(screen.queryByTestId('jets-seat-cross')).not.toBeInTheDocument();
    });
  });

  describe('when colorTheme.seatUnavailableCrossColor is not set', () => {
    it('draws an unavailable seat as before: number shown, regular icon, no cross', () => {
      const data = seatDataEconomy({ status: 'unavailable', color: 'dimgrey', number: '30C' });
      const { container } = setup({ data });

      expect(screen.queryByTestId('jets-seat-cross')).not.toBeInTheDocument();
      expect(screen.getByText('30C')).toHaveClass('jets-seat-number');
      expect(screen.getByText('30C')).not.toHaveClass('jets-visually-hidden');
      expect(screen.getByText('30C').className).toBe(`jets-seat-number ST-${data.seatIconType}`);

      const holder = document.createElement('div');
      holder.innerHTML = DOMPurify.sanitize(
        seatTemplateService.getSeatIcon(data.seatType, {
          strokeColor: CONFIG_MOCK.colorTheme.seatStrokeColor,
          armrestColor: CONFIG_MOCK.colorTheme.seatArmrestColor,
          fillColor: 'dimgrey',
          strokeWidth: CONFIG_MOCK.colorTheme.seatStrokeWidth,
        })
      );

      expect(container.querySelector('.jets-seat-svg').innerHTML).toBe(holder.innerHTML);
    });
  });
});
