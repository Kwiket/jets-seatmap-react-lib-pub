import React from 'react';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import { JetsSeatMap } from './SeatMap';
import { flightDetails } from './__fixtures__/seatMapApiGetPlaneFeatures';
import { CONFIG_MOCK } from '../Demo/constants';
import { cabin, entertainment, power, seatDetails, wifi } from './__fixtures__/seatMapApiPostDataResponse';

const setup = ({
  flight,
  availability,
  passengers,
  currentDeckIndex,
  configOverrides,
  onSeatMapInited,
  onAvailabilityApplied,
  onSeatSelected,
  onSeatUnselected,
  componentOverrides = {},
}) => {
  const config = {
    ...CONFIG_MOCK,
    ...configOverrides,
  };
  return render(
    <JetsSeatMap
      flight={flight}
      availability={availability}
      passengers={passengers}
      currentDeckIndex={currentDeckIndex}
      config={config}
      onSeatMapInited={onSeatMapInited}
      onAvailabilityApplied={onAvailabilityApplied}
      onSeatSelected={onSeatSelected}
      onSeatUnselected={onSeatUnselected}
      componentOverrides={componentOverrides}
    />
  );
};

const mockPostData = jest.fn();

jest.mock('./api', () => {
  const module = jest.requireActual('./api');
  return {
    ...module,
    JetsSeatMapApiService: class extends module.JetsSeatMapApiService {
      postData = mockPostData;
    },
  };
});

describe('JetsSeatMap', () => {
  const flight = flightDetails();

  beforeEach(() => {
    const singleCabinResponseFixture = [
      {
        id: '1111',
        cabin: cabin(),
        entertainment: entertainment(),
        power: power(),
        wifi: wifi(),
        seatDetails: seatDetails(),
      },
    ];
    mockPostData.mockImplementation(() => singleCabinResponseFixture);
  });

  it('should show the tooltip with the correct data when a seat is clicked', async () => {
    setup({
      flight: flight,
      availability: null,
      passengers: null,
      currentDeckIndex: 0,
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText(/33A/));
    });

    await waitFor(() => {
      expect(screen.getByText(/Premium Economy 33A/)).toBeInTheDocument();
      expect(screen.getByText(/Select/)).toBeInTheDocument();
    });
  });

  it('should show a custom tooltip when provided', async () => {
    const customTooltip = () => <div>Custom Tooltip</div>;

    setup({
      flight: flight,
      availability: null,
      passengers: null,
      currentDeckIndex: 0,
      componentOverrides: {
        JetsTooltip: customTooltip,
      },
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText(/33A/));
    });

    await waitFor(() => {
      expect(screen.getByText(/Custom Tooltip/)).toBeVisible();
    });
  });

  it('should show a custom tooltip view when provided', async () => {
    const customTooltipView = ({ elementRef }) => <div ref={elementRef}>Custom Tooltip View</div>;

    setup({
      flight: flight,
      availability: null,
      passengers: null,
      currentDeckIndex: 0,
      componentOverrides: {
        JetsTooltipView: customTooltipView,
      },
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText(/33A/));
    });

    await waitFor(() => {
      expect(screen.getByText(/Custom Tooltip View/)).toBeVisible();
    });
  });

  it('should trigger onSeatSelected when a passenger selects an available seat', async () => {
    const passengers = [
      {
        id: '1',
        seat: null,
        passengerLabel: 'John Doe',
        passengerColor: 'brown',
        readOnly: false,
      },
    ];

    const availability = [
      {
        currency: 'EUR',
        label: '33A',
        price: 5,
      },
    ];

    const onSeatSelected = jest.fn();

    const { rerender } = setup({
      flight,
      availability,
      passengers,
      currentDeckIndex: 1,
      onSeatSelected,
    });

    await waitFor(() => {
      rerender(
        <JetsSeatMap
          flight={flight}
          passengers={passengers}
          availability={availability}
          currentDeckIndex={1}
          onSeatSelected={onSeatSelected}
        />
      );
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText(/33A/));
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText(/Select/));
    });

    expect(onSeatSelected).toHaveBeenCalledTimes(1);
    expect(onSeatSelected).toHaveBeenCalledWith([
      {
        abbr: 'JD',
        id: '1',
        passengerColor: 'brown',
        passengerLabel: 'John Doe',
        readOnly: false,
        seat: { price: 'EUR 5', currency: 'EUR', priceValue: 5, seatLabel: '33A' },
      },
    ]);
  });

  it('should not allow selecting a seat that is not available', async () => {
    const onSeatSelected = jest.fn();
    const onSeatUnselected = jest.fn();

    setup({
      flight: flight,
      availability: [],
      passengers: [],
      currentDeckIndex: 0,
      onSeatSelected,
      onSeatUnselected,
    });

    await waitFor(() => {
      expect(screen.getByText(/33A/)).toBeInTheDocument();
    });

    const seatWrappers = screen.getAllByTestId('jets-seat');
    const seat33A = seatWrappers.find(el => el.textContent.match(/33A/));
    expect(seat33A).toHaveClass('jets-unavailable');

    fireEvent.click(screen.getByText(/33A/));

    await waitFor(() => {
      expect(screen.queryByText(/Select/)).not.toBeInTheDocument();
    });

    expect(onSeatSelected).not.toHaveBeenCalled();
    expect(onSeatUnselected).not.toHaveBeenCalled();
  });

  it('should not allow the second passenger to select a seat already selected by the first passenger', async () => {
    const passengers = [
      {
        id: '1',
        seat: null,
        passengerLabel: 'John Doe',
        passengerColor: 'brown',
        readOnly: false,
      },
      {
        id: '2',
        seat: null,
        passengerLabel: 'Jane Smith',
        passengerColor: 'blue',
        readOnly: false,
      },
    ];

    const availability = [
      {
        currency: 'EUR',
        label: '33A',
        price: 5,
      },
      {
        currency: 'EUR',
        label: '33B',
        price: 10,
      },
    ];

    const onSeatSelected = jest.fn();
    const config = { ...CONFIG_MOCK };

    const { rerender } = setup({
      flight,
      availability,
      passengers,
      currentDeckIndex: 0,
      onSeatSelected,
    });

    await waitFor(() => {
      expect(screen.getByText(/33A/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText(/33A/));
    await waitFor(() => {
      expect(screen.getByText(/Select/)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText(/Select/));

    expect(onSeatSelected).toHaveBeenCalledTimes(1);
    expect(onSeatSelected).toHaveBeenCalledWith([
      expect.objectContaining({
        id: '1',
        passengerLabel: 'John Doe',
        seat: expect.objectContaining({ seatLabel: '33A' }),
      }),
      expect.objectContaining({
        id: '2',
        passengerLabel: 'Jane Smith',
        seat: null,
      }),
    ]);

    // we can now use the passengers after the first select to rerender the component
    const passengersAfterFirstSelect = onSeatSelected.mock.calls[0][0];

    rerender(
      <JetsSeatMap
        flight={flight}
        passengers={passengersAfterFirstSelect}
        availability={availability}
        currentDeckIndex={0}
        config={config}
        onSeatSelected={onSeatSelected}
      />
    );

    await waitFor(() => {
      fireEvent.click(screen.getByText(/33A/));
    });
    // verify that the seat is not available to select, but can be unselected
    await waitFor(() => {
      expect(screen.getByText(/Unselect/)).toBeInTheDocument();
      expect(screen.getByText(/John Doe/)).toBeInTheDocument();
      expect(screen.queryByText(/Select/)).not.toBeInTheDocument();
    });

    expect(onSeatSelected).toHaveBeenCalledTimes(1);
  });

  it('should not render a visible restriction reason for a disabled Select button by default (flag off)', async () => {
    const availability = [{ currency: 'EUR', label: '33A', price: 5 }];

    setup({
      flight,
      availability,
      passengers: [],
      currentDeckIndex: 0,
    });

    await waitFor(() => {
      expect(screen.getByText(/33A/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText(/33A/));

    await waitFor(() => {
      expect(screen.getByText(/Select/)).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Select/ })).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByText(/No passenger available to select/)).not.toBeInTheDocument();
  });

  it('should render a visible restriction reason wired via aria-describedby when config.wcag.visibleRestrictionReason is on', async () => {
    const availability = [{ currency: 'EUR', label: '33A', price: 5 }];

    setup({
      flight,
      availability,
      passengers: [],
      currentDeckIndex: 0,
      configOverrides: { wcag: { visibleRestrictionReason: true } },
    });

    await waitFor(() => {
      expect(screen.getByText(/33A/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText(/33A/));

    await waitFor(() => {
      expect(screen.getByText(/Select/)).toBeInTheDocument();
    });

    const reason = screen.getByText(/No passenger available to select/);
    expect(reason).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Select/ })).toHaveAttribute('aria-describedby', reason.id);
  });

  it('should trigger onSeatUnselected when a passenger unselects a seat they just selected', async () => {
    const passengers = [
      {
        id: '1',
        seat: null,
        passengerLabel: 'John Doe',
        passengerColor: 'brown',
        readOnly: false,
      },
    ];

    const availability = [
      {
        currency: 'EUR',
        label: '33A',
        price: 5,
      },
    ];

    const onSeatSelected = jest.fn();
    const onSeatUnselected = jest.fn();

    const { rerender } = setup({
      flight,
      availability: null,
      passengers: null,
      currentDeckIndex: 0,
    });

    rerender(
      <JetsSeatMap
        flight={flight}
        passengers={passengers}
        availability={availability}
        currentDeckIndex={1}
        onSeatSelected={onSeatSelected}
        onSeatUnselected={onSeatUnselected}
      />
    );

    await waitFor(() => {
      fireEvent.click(screen.getByText(/33A/));
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText(/Select/));
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText(/33A/));
    });

    await waitFor(() => {
      fireEvent.click(screen.getByText(/Unselect/));
    });

    expect(onSeatUnselected).toHaveBeenCalledTimes(1);
    expect(onSeatUnselected).toHaveBeenCalledWith([
      { abbr: 'JD', id: '1', passengerColor: 'brown', passengerLabel: 'John Doe', readOnly: false, seat: null },
    ]);
  });

  it('should show no price in the tooltip when the wildcard has no currency', async () => {
    setup({
      flight,
      availability: [{ label: '*', color: '#8fb947' }],
      passengers: [],
      currentDeckIndex: 0,
    });

    await waitFor(() => {
      expect(screen.getByText(/33A/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText(/33A/));

    await waitFor(() => {
      expect(screen.getByText(/Select/)).toBeInTheDocument();
    });

    expect(document.querySelector('.jets-tooltip--header-price')).toBeEmptyDOMElement();
    expect(screen.queryByText(/undefined/)).not.toBeInTheDocument();
  });

  it.each([
    [
      'should list only missing seats, not the wildcard',
      [{ label: '*' }, { label: '33A' }, { label: '99Z' }],
      ['33A'],
      ['99Z'],
    ],
    ['should list no seats when only the wildcard is given', [{ label: '*' }], [], []],
  ])('%s in onAvailabilityApplied', async (_, availability, existingSeatLabels, nonExistingSeatLabels) => {
    const onAvailabilityApplied = jest.fn();

    const { rerender } = setup({
      flight,
      availability: null,
      passengers: [],
      currentDeckIndex: 0,
      onAvailabilityApplied,
    });

    await waitFor(() => {
      expect(screen.getByText(/33A/)).toBeInTheDocument();
    });

    rerender(
      <JetsSeatMap
        flight={flight}
        availability={availability}
        passengers={[]}
        currentDeckIndex={0}
        config={CONFIG_MOCK}
        onAvailabilityApplied={onAvailabilityApplied}
      />
    );

    await waitFor(() => {
      expect(onAvailabilityApplied).toHaveBeenLastCalledWith({ existingSeatLabels, nonExistingSeatLabels });
    });
  });
});
