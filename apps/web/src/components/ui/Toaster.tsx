import { Toaster as Sonner } from 'sonner';

export { toast } from 'sonner';

/** App-wide toast host. Short messages such as "Link copied" or "Trip updated". */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      offset={{ bottom: 'calc(110px + env(safe-area-inset-bottom))' }}
      duration={2500}
      toastOptions={{
        classNames: {
          toast:
            '!bg-header-dark !text-brand-ink !rounded-full !border-0 !px-5 !py-3 !text-sm !font-medium',
        },
      }}
    />
  );
}
