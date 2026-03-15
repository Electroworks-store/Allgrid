import { GridCanvas } from "@/components/GridCanvas";

interface GridPageProps {
  modalOpen: boolean;
  onCloseModal: () => void;
}

export function GridPage({ modalOpen, onCloseModal }: GridPageProps) {
  return (
    <div className="mx-auto max-w-[1440px]">
      <GridCanvas modalOpen={modalOpen} onCloseModal={onCloseModal} />
    </div>
  );
}
