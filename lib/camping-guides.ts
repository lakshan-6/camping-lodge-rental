const campingGuides = {
  'Your camping checklist': {
    original: 'Pack shelter, water, lighting, warm layers, first aid and waste bags. Check the weather before leaving.',
    sections: [
      ['Shelter and sleep', 'Check the tent capacity against your group size. At pickup, count the poles, pegs and guy lines and check that the rainfly is included. Pack a sleeping mat and a sleeping bag for each camper.'],
      ['Water, lighting and clothing', 'Bring drinking water for the trip and check where it can be refilled. Pack food, a headlamp with spare batteries, rain protection, warm layers, a first-aid kit and a bag for your rubbish.'],
      ['Before leaving', 'Check the forecast and severe-weather advisories. Save your route offline and tell someone where you are staying and when you plan to return.'],
    ],
    sources: [
      ['Sri Lanka Department of Meteorology', 'https://meteo.gov.lk/en/'],
      ['National Park Service camping essentials', 'https://www.nps.gov/articles/10essentials.htm'],
    ],
  },
  'Pitching a tent': {
    original: 'Choose level ground away from flood channels. Secure all guy lines and follow the manufacturer instructions.',
    sections: [
      ['Choose the pitch', 'Use an established, level pitch away from streambeds, low spots that collect rainwater and dead branches overhead. Walk around it before unpacking to check where the tent and guy lines will fit.'],
      ['Set up before dark', 'Follow the instructions for the tent you rented. Assemble the poles, attach the tent body and fit the rainfly in the specified order. Stake the corners and secure the guy lines, keeping them clear of walkways.'],
      ['Check before settling in', 'Check that the rainfly is tensioned and vents can stay open as designed. Keep the cooking area separate from the tent and pack all the poles, pegs and guy lines when you leave.'],
    ],
    sources: [
      ['National Park Service campsite setup guide', 'https://home.nps.gov/subjects/camping/finding-and-setting-up-a-campsite.htm'],
    ],
  },
  'Camping responsibly near Kandy': {
    original: 'Obtain landowner permission, check local restrictions, avoid fires where prohibited and take all litter home.',
    sections: [
      ['Confirm permission', 'Ask the landowner or campsite operator before pitching a tent. For a national park, check overnight access with the Department of Wildlife Conservation. Its day-visitor permit terms require written approval from the warden for overnight camping.'],
      ['Check conditions and site rules', 'Check the local forecast and advisories before travelling. Ask the operator about access, drinking water, toilets and any rules on cooking or fires. Follow posted rules and use the designated pitch.'],
      ['Leave the site clean', 'Pack out food scraps and other rubbish. Keep food secured, give wildlife space and leave plants and natural objects where you found them.'],
    ],
    sources: [
      ['Department of Wildlife Conservation permit terms', 'https://dwc.lankagate.gov.lk/DWCEpermitApp/termsconditions.action'],
      ['Sri Lanka Department of Meteorology', 'https://meteo.gov.lk/en/'],
    ],
  },
};

export function getCampingGuide(title: string, content: string) {
  const guide = campingGuides[title as keyof typeof campingGuides];
  return guide?.original && guide.original === content?.trim() ? guide : undefined;
}
