import { CONFIG_MOCK } from '../Demo/constants';
import { render, waitFor } from '@testing-library/react';
import { JetsSeatMap } from './SeatMap';
import { flightDetails } from './__fixtures__/seatMapApiGetPlaneFeatures';
import { availability, passenger } from './__fixtures__/SeatMapService';
import {
  cabin,
  cabinItem,
  deck,
  entertainment,
  power,
  row,
  seat,
  seatDetails,
  wifi,
} from './__fixtures__/seatMapApiPostDataResponse';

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

const setup = ({ flight, availability, passengers, currentDeckIndex, configOverrides, onSeatMapInited }) => {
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
    />
  );
};

describe('JetsSeatMap', () => {
  describe('when seat map data is updated', () => {
    it('should not get seat map data again after availability has changed', async () => {
      const flight = flightDetails();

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

      const mockOnSeatMapInited = jest.fn();
      mockPostData.mockImplementation(() => singleCabinResponseFixture);

      const { rerender } = setup({
        flight,
        availability: null,
        passengers: null,
        currentDeckIndex: 0,
        onSeatMapInited: mockOnSeatMapInited,
      });

      rerender(
        <JetsSeatMap
          flight={flight}
          availability={[availability()]}
          passengers={null}
          currentDeckIndex={0}
          config={CONFIG_MOCK}
          onSeatMapInited={mockOnSeatMapInited}
        />
      );

      await waitFor(() => {
        expect(mockOnSeatMapInited).toHaveBeenCalledTimes(1);
        expect(mockPostData).toHaveBeenCalledTimes(1);
      });
    });

    it('should not get seat map data again after passengers has changed', async () => {
      const flight = flightDetails();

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

      const mockOnSeatMapInited = jest.fn();
      mockPostData.mockImplementation(() => singleCabinResponseFixture);

      const { rerender } = setup({
        flight,
        availability: null,
        passengers: null,
        currentDeckIndex: 0,
        onSeatMapInited: mockOnSeatMapInited,
      });

      rerender(
        <JetsSeatMap
          flight={flight}
          availability={null}
          passengers={[passenger()]}
          currentDeckIndex={0}
          config={CONFIG_MOCK}
          onSeatMapInited={mockOnSeatMapInited}
        />
      );

      await waitFor(() => {
        expect(mockOnSeatMapInited).toHaveBeenCalledTimes(1);
        expect(mockPostData).toHaveBeenCalledTimes(1);
      });
    });

    it('should update the deck information if the active deck has changed', async () => {
      const flight = flightDetails();
      const upperAndLowerDecksCabinResponseFixture = [
        {
          id: '1111',
          seatDetails: seatDetails({
            decks: [
              deck({
                level: 0,
                rows: [
                  row({
                    classCode: 'E',
                    seats: [
                      seat({
                        number: '1A',
                      }),
                    ],
                  }),
                ],
              }),
              deck({
                level: 1,
                rows: [
                  row({
                    classCode: 'F',
                    seats: [
                      seat({
                        number: '2B',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        },
        cabinItem({ id: '1111:F' }),
        cabinItem({ id: '1111:E' }),
      ];

      const mockOnSeatMapInited = jest.fn();
      const onLayoutUpdated = jest.fn();
      mockPostData.mockImplementation(() => upperAndLowerDecksCabinResponseFixture);

      const { rerender } = setup({
        flight,
        availability: null,
        passengers: null,
        currentDeckIndex: 0,
        onSeatMapInited: mockOnSeatMapInited,
      });

      rerender(
        <JetsSeatMap
          flight={flight}
          availability={[availability()]}
          passengers={null}
          currentDeckIndex={1}
          config={CONFIG_MOCK}
          onSeatMapInited={mockOnSeatMapInited}
          onLayoutUpdated={onLayoutUpdated}
        />
      );

      await waitFor(() => {
        expect(mockOnSeatMapInited).toHaveBeenCalledTimes(1);
        expect(mockPostData).toHaveBeenCalledTimes(1);
        expect(onLayoutUpdated).toHaveBeenCalledTimes(2);
        expect(onLayoutUpdated).toHaveBeenNthCalledWith(1, expect.objectContaining({ currentDeckIndex: 0 }));
        expect(onLayoutUpdated).toHaveBeenNthCalledWith(2, expect.objectContaining({ currentDeckIndex: 1 }));
      });
    });
  });

  describe('onSeatMapInited', () => {
    const twoDecksResponseFixture = () => [
      {
        ...cabinItem({ id: '1111' }),
        seatDetails: seatDetails({
          decks: [
            deck({
              rows: [
                row({ classCode: 'F', number: 1, topOffset: 0, seats: [seat({ number: '1A' })] }),
                row({ classCode: 'B', number: 2, topOffset: 200, seats: [seat({ number: '2A' })] }),
                row({ classCode: 'B', number: 3, topOffset: 400, seats: [seat({ number: '3A' })] }),
                row({ classCode: 'E', number: 4, topOffset: 600, seats: [seat({ number: '4A' })] }),
              ],
            }),
            deck({
              level: 2,
              rows: [
                row({ classCode: 'E', number: 5, topOffset: 0, seats: [seat({ number: '5A' })] }),
                row({ classCode: 'P', number: 6, topOffset: 200, seats: [seat({ number: '6A' })] }),
              ],
            }),
          ],
        }),
      },
    ];

    it('should send all cabins of the plane, in order, with the titles shown on the map', async () => {
      const onSeatMapInited = jest.fn();
      mockPostData.mockImplementation(twoDecksResponseFixture);

      setup({ flight: flightDetails(), currentDeckIndex: 0, onSeatMapInited });

      await waitFor(() => expect(onSeatMapInited).toHaveBeenCalledTimes(1));

      const data = onSeatMapInited.mock.calls[0][0];
      expect(data.allCabins).toEqual([
        { code: 'F', title: 'First' },
        { code: 'B', title: 'Business' },
        { code: 'E', title: 'Economy' },
        { code: 'P', title: 'Premium' },
      ]);
      expect(data.decksCount).toBe(2);
      expect(data).toEqual(
        expect.objectContaining({
          heightInPx: expect.any(Number),
          widthInPx: expect.any(Number),
          scaleFactor: expect.any(Number),
          currentDeckIndex: 0,
          plane: expect.any(Object),
        })
      );
      expect(data).not.toHaveProperty('error');
    });

    it('should use the localized titles when no custom titles are set', async () => {
      const onSeatMapInited = jest.fn();
      mockPostData.mockImplementation(twoDecksResponseFixture);

      setup({
        flight: flightDetails(),
        currentDeckIndex: 0,
        configOverrides: { customCabinTitles: undefined, lang: 'DE' },
        onSeatMapInited,
      });

      await waitFor(() => expect(onSeatMapInited).toHaveBeenCalledTimes(1));

      expect(onSeatMapInited.mock.calls[0][0].allCabins).toEqual([
        { code: 'F', title: 'Erste Klasse' },
        { code: 'B', title: 'Business-Klasse' },
        { code: 'E', title: 'Economy-Klasse' },
        { code: 'P', title: 'Premiumklasse' },
      ]);
    });

    it('should not send cabins when the seat map fails to load', async () => {
      const onSeatMapInited = jest.fn();
      mockPostData.mockImplementation(() => [{ id: '1111', error: 'no seat map' }]);

      setup({ flight: flightDetails(), currentDeckIndex: 0, onSeatMapInited });

      await waitFor(() => expect(onSeatMapInited).toHaveBeenCalledTimes(1));

      const data = onSeatMapInited.mock.calls[0][0];
      expect(data.error).toBe('no seat map');
      expect(data).not.toHaveProperty('allCabins');
    });
  });
});
