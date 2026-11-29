import { useRef } from 'react';
import { Link } from 'react-router';
import styled, { css } from 'styled-components';
import type { DanceVideoRecord } from '@/core/db';
import { VideoIcon } from '@/ui';
import { useMediaBlob } from '../data/hooks';
import { formatClipLength } from '../domain';
import { useBlobSource } from '../hooks/useBlobSource';
import { VIDEO_KIND_LABELS } from '../labels';

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/** A clip's preview tile, linking to the player. */
export function VideoThumb({ video }: { video: DanceVideoRecord }) {
  const thumbnail = useMediaBlob(video.thumbnailFileId);
  const imageRef = useRef<HTMLImageElement>(null);
  useBlobSource(imageRef, thumbnail);

  return (
    <Tile to={`/dance/videos/${video.id}`} aria-label={`${VIDEO_KIND_LABELS[video.kind]} video`}>
      <Frame>
        {thumbnail ? <img ref={imageRef} alt="" /> : <VideoIcon size={26} />}
        {video.durationSeconds !== null && (
          <Length>{formatClipLength(video.durationSeconds)}</Length>
        )}
      </Frame>
      <Caption>
        <strong>{VIDEO_KIND_LABELS[video.kind]}</strong>
        <span>{dateFormat.format(video.recordedAt)}</span>
      </Caption>
    </Tile>
  );
}

const Tile = styled(Link)`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.space[1]};
    color: inherit;
    text-decoration: none;

    &:active {
      opacity: 0.7;
    }
  `}
`;

const Frame = styled.span`
  ${({ theme }) => css`
    position: relative;
    display: grid;
    overflow: hidden;
    place-items: center;
    aspect-ratio: 3 / 4;
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.md};
    background: ${theme.colors.surfaceRaised};
    color: ${theme.colors.textTertiary};

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `}
`;

const Length = styled.span`
  ${({ theme }) => css`
    position: absolute;
    right: 6px;
    bottom: 6px;
    padding: 1px 6px;
    border-radius: ${theme.radii.full};
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    font-size: ${theme.font.caption};
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  `}
`;

const Caption = styled.span`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    font-size: ${theme.font.caption};

    strong {
      font-weight: 600;
    }

    span {
      color: ${theme.colors.textSecondary};
    }
  `}
`;
