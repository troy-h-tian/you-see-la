# You See LA

You See LA helps LA28 visitors add a stop at a local small business on the way to an event. Visitors use the app. Independent, locally owned shops benefit from the extra foot traffic.

The launch corridor runs along Crenshaw and the K Line to Inglewood and SoFi Stadium. Recommendations reflect the visitor's interests and a shop's qualities, such as being family-owned, unusual, or especially good at what it does. An internal community boost represents a shop's need for foot traffic and affects ranking only. The data pipeline selects shop records from OpenStreetMap and LA City business listings.

## Proof of concept

The iOS and Android app runs in Expo Go with local JSON, a simulated location and clock, and no backend or accounts. It supports English and Spanish. The second locale is configurable through the shared domain contract.

1. Welcome and language selection, then where the visitor is starting from.
2. Add your event tickets from a demo event list.
3. Pick interests.
4. Schedule shows the event timeline, including planned stops.
5. Stops shows suggested shops and lets the visitor add a stop from the list or a pin, updating the route.
6. Nearby alert signals a shop close to the route. The alert is the app's one confetti moment.
7. Shop card shows a photo with permission, the owner's pick, price range, hours, and directions when available.

After onboarding, the app is one screen: the route map fills it, and a footer offers Schedule, Stops, and You. Each opens in a sheet over the map that drags between closed, half open, and open. You lets visitors manage language, interests, and tickets.

## Pilot MVP

The single-corridor pilot stays runnable in Expo Go. It adds Supabase on the free tier, foreground GPS, a private web link for owners to update their information, and “I went” check-ins.

## Scope and budget

Both stages exclude official LA28 branding, ticketing integrations, payments, rewards, reviews, closure-aware routing, and ML ranking. Use only free tools and tiers that require neither a paid plan nor a credit card.
