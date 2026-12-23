import { Card } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';

type Props = {
  femalesOnly: boolean;
  /** Left out when there is a price per seat instead. */
  shareCost?: boolean;
  onFemalesOnly: (value: boolean) => void;
  onShareCost: (value: boolean) => void;
};

/** Females only and Share cost switches, each in its own card (spec 7.5). */
export function OptionsCards({ femalesOnly, shareCost, onFemalesOnly, onShareCost }: Props) {
  return (
    <>
      <Card variant="outlined" className="p-4">
        <Switch
          label="Females only"
          checked={femalesOnly}
          onCheckedChange={onFemalesOnly}
          description="Only women can request to join. Your trip shows a Females only label on the Trips page."
        />
      </Card>
      {shareCost === undefined ? null : (
        <Card variant="outlined" className="p-4">
          <Switch
            label="Share cost"
            checked={shareCost}
            onCheckedChange={onShareCost}
            description="The total cost is split equally among travellers and shown on the trip before anyone requests."
          />
        </Card>
      )}
    </>
  );
}
