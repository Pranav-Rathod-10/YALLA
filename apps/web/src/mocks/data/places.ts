import type { Place } from '@yalla/api-client';

const TZ = 'Asia/Kolkata';
const p = (
  id: string,
  name: string,
  address: string,
  city: string,
  lat: number,
  lng: number,
): Place => ({
  id: `place-${id}`,
  name,
  address,
  city,
  lat,
  lng,
  timezone: TZ,
});

// Spec section 11 places.
export const places: Place[] = [
  p('panjim', 'Panjim', 'Panjim, North Goa, Goa', 'Panjim', 15.4909, 73.8278),
  p('margao', 'Margao', 'Margao, South Goa, Goa', 'Margao', 15.2832, 73.9862),
  p('vasco', 'Vasco da Gama', 'Vasco da Gama, South Goa, Goa', 'Vasco', 15.3982, 73.8113),
  p('mapusa', 'Mapusa', 'Mapusa, North Goa, Goa', 'Mapusa', 15.5937, 73.8142),
  p('calangute', 'Calangute', 'Calangute, North Goa, Goa', 'Calangute', 15.5439, 73.7553),
  p('candolim', 'Candolim', 'Candolim, North Goa, Goa', 'Candolim', 15.5184, 73.7622),
  p('anjuna', 'Anjuna', 'Anjuna, North Goa, Goa', 'Anjuna', 15.5736, 73.7413),
  p('vagator', 'Vagator', 'Vagator, North Goa, Goa', 'Vagator', 15.6, 73.7353),
  p('palolem', 'Palolem', 'Palolem, Canacona, South Goa', 'Palolem', 15.01, 74.0232),
  p('old-goa', 'Old Goa', 'Old Goa, Tiswadi, Goa', 'Old Goa', 15.5009, 73.9116),
  p('ponda', 'Ponda', 'Ponda, North Goa, Goa', 'Ponda', 15.4027, 74.0151),
  p('dabolim', 'Dabolim Airport', 'Dabolim, Vasco da Gama, Goa', 'Vasco', 15.3808, 73.8314),
  p('mopa', 'Manohar International Airport', 'Mopa, Pernem, North Goa', 'Mopa', 15.7441, 73.8647),
  p('dudhsagar', 'Dudhsagar Falls', 'Sonaulim, Sanguem, Goa border', 'Sanguem', 15.3144, 74.3143),
  p('gokarna', 'Gokarna', 'Gokarna, Uttara Kannada, Karnataka', 'Gokarna', 14.5479, 74.3188),
  p('hampi', 'Hampi', 'Hampi, Vijayanagara, Karnataka', 'Hampi', 15.335, 76.46),
  p('karwar', 'Karwar', 'Karwar, Uttara Kannada, Karnataka', 'Karwar', 14.8137, 74.129),
];

export const placeByName = (name: string): Place => {
  const found = places.find((x) => x.name === name);
  if (!found) throw new Error(`Unknown mock place: ${name}`);
  return found;
};
