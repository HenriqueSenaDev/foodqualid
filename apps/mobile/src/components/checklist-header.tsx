import { SecondaryHeader, SecondaryHeaderProps } from './secondary-header';

export type ChecklistHeaderProps = SecondaryHeaderProps;

export function ChecklistHeader(props: ChecklistHeaderProps) {
  return <SecondaryHeader {...props} />;
}
