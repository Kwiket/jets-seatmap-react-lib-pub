import React from 'react';
import DOMPurify from 'dompurify';

import { seatTemplateService } from '../../service';

export const SeatIcon = ({ seatType, style, unavailableStyle }) => {
  const seatIcon = unavailableStyle
    ? seatTemplateService.getUnavailableSeatIcon(seatType, unavailableStyle)
    : seatTemplateService.getSeatIcon(seatType, style);
  const sanitizedSeatIcon = DOMPurify.sanitize(seatIcon);
  return (
    <div
      className="jets-seat-svg"
      aria-hidden="true"
      dangerouslySetInnerHTML={{
        __html: sanitizedSeatIcon,
      }}
    />
  );
};

export default SeatIcon;
