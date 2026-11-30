import { Fragment } from 'react';
import { Text } from '@/design/components';

const SEPARATOR = '  ·  ';

/** Why a shop is recommended, read as one line of text rather than a row of chips. */
export function ReasonLine({ labels }: { labels: readonly string[] }) {
  if (labels.length === 0) return null;
  return (
    <Text variant="label">
      {labels.map((label, index) => (
        <Fragment key={label}>
          {index > 0 ? (
            <Text variant="label" color="textMuted">
              {SEPARATOR}
            </Text>
          ) : null}
          <Text variant="label">{label}</Text>
        </Fragment>
      ))}
    </Text>
  );
}
