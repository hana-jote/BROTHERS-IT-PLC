import QRCode from 'react-qr-code'

type TicketQrCodeProps = {
  ticketNumber: string
  size?: number
}

export function TicketQrCode({ ticketNumber, size = 96 }: TicketQrCodeProps) {
  return (
    <div className="shrink-0 rounded-lg bg-white p-2" role="img" aria-label={`QR code for ticket ${ticketNumber}`}>
      {/* Scanners need dark-on-light contrast, so the code keeps fixed colors in both themes. */}
      <QRCode value={ticketNumber} size={size} bgColor="#ffffff" fgColor="#000000" />
    </div>
  )
}
