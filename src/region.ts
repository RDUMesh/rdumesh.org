import area from '../catalog/service-area.json'
import resources from '../catalog/resources.json'
export const seats = area.seats
export const origin = resources.portal
export const card = origin + 'rdumesh-card.png'
export const summary = 'RDUMesh coordinates MeshCore in Raleigh, Durham, Chapel Hill and all 16 North Carolina counties served by Raleigh-Durham International Airport (RDU).'

const city = (name: string) => ({ '@type': 'City', name: name + ', North Carolina' })
const areas = Object.entries(seats).flatMap(([county, seat]) => {
  const area = { '@type': 'AdministrativeArea', name: county + ' County, North Carolina' }
  return [area, { ...city(seat), containedInPlace: area }]
})
export const website = {
  '@context': 'https://schema.org', '@type': 'WebSite',
  name: resources.name, url: origin, inLanguage: 'en-US', description: summary, image: card,
  about: { '@type': 'SoftwareApplication', name: 'MeshCore', url: 'https://meshcore.io/' },
  publisher: {
    '@type': 'Organization', '@id': origin + '#organization', name: resources.name,
    url: origin, logo: origin + 'nc.png', areaServed: [...areas, ...area.cities.map(city)]
  }
}
