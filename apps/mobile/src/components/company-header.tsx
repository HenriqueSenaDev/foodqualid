import { SecondaryHeader } from './secondary-header';

type CompanyHeaderProps = {
  name: string;
  address?: string | null;
  onBack: () => void;
  onEdit?: () => void;
  onArchive?: () => void;
};

export function CompanyHeader({ name, address, onBack, onEdit, onArchive }: CompanyHeaderProps) {
  return (
    <SecondaryHeader
      companyName={name}
      title="Início"
      subtitle={address}
      onBack={onBack}
      onEdit={onEdit}
      onArchive={onArchive}
    />
  );
}
