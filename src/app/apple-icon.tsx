import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background:
            'radial-gradient(circle at 25% 25%, #8b5cf6 0%, #312e81 45%, #0b1020 100%)',
        }}
      >
        <svg width="96" height="96" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 8L60 40L92 50L60 60L50 92L40 60L8 50L40 40L50 8Z"
            fill="#f8fafc"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
