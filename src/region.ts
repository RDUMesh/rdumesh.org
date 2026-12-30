// Same service area as the RDUMesh flasher. Keys are counties, values are seats.
export const seats = {
  Chatham: 'Pittsboro', Durham: 'Durham', Edgecombe: 'Tarboro',
  Franklin: 'Louisburg', Granville: 'Oxford', Harnett: 'Lillington',
  Johnston: 'Smithfield', Lee: 'Sanford', Nash: 'Nashville',
  Orange: 'Hillsborough', Person: 'Roxboro', Vance: 'Henderson',
  Wake: 'Raleigh', Warren: 'Warrenton', Wayne: 'Goldsboro', Wilson: 'Wilson'
}

export const origin = 'https://rdumesh.org/'
export const card = origin + 'rdumesh-card.png'
export const summary = 'RDUMesh coordinates MeshCore in Raleigh, Durham, Chapel Hill and all 16 North Carolina counties served by Raleigh-Durham International Airport (RDU).'

const city = (name: string) => ({ '@type': 'City', name: name + ', North Carolina' })
const areas = Object.entries(seats).flatMap(([county, seat]) => {
  const area = { '@type': 'AdministrativeArea', name: county + ' County, North Carolina' }
  return [area, { ...city(seat), containedInPlace: area }]
})
export const website = {
  '@context': 'https://schema.org', '@type': 'WebSite',
  name: 'RDUMesh', url: origin, inLanguage: 'en-US', description: summary, image: card,
  about: { '@type': 'SoftwareApplication', name: 'MeshCore', url: 'https://meshcore.io/' },
  publisher: {
    '@type': 'Organization', '@id': origin + '#organization', name: 'RDUMesh',
    url: origin, logo: origin + 'nc.png', areaServed: [...areas, city('Chapel Hill')]
  }
}
