// The words of the film. say = what the voice reads, cap = what the caption shows, when the two differ.

/** The moment of the film that waits on the page as a still picture, in seconds. */
export const poster = 8.95;

export const chapters = [
  {
    id: 'intro',
    title: 'Amazon VPC in three minutes',
    atLeast: 15.4, // seconds: the chapter times on the page count on this length
    lines: [
      { say: 'This is Amazon V P C, in about three minutes.', cap: 'This is Amazon VPC, in about three minutes.' },
      'Our small online shop has its servers. Now it needs a network around them.',
      {
        say: 'Each chapter of this lesson adds one piece: a wall, a door, a guard, or a road.',
        cap: 'Each chapter of this lesson adds one piece: a wall, a door, a guard or a road.',
      },
    ],
  },
  {
    id: 'vpc',
    title: 'Your own network inside AWS',
    lines: [
      {
        say: 'A V P C is a private network, inside one A W S Region. Nobody else is in it.',
        cap: 'A VPC is a private network inside one AWS Region. Nobody else is in it.',
      },
      'You choose its range of addresses.',
      'Then you cut that range into subnets. Each subnet sits in a single Availability Zone.',
    ],
  },
  {
    id: 'routes',
    title: 'Public or private? Read the route',
    lines: [
      'At first, nothing comes in, and nothing goes out.',
      'So we attach an internet gateway, and add a route to it. This subnet is now public, and customers can reach the web server.',
      'The database stays in a private subnet. It has no such route, so nobody on the internet can reach it.',
      {
        say: 'But it still needs updates. The nat gateway lets it go out, and lets nobody in.',
        cap: 'But it still needs updates. The NAT gateway lets it go out, and lets nobody in.',
      },
    ],
  },
  {
    id: 'security',
    title: 'Two guards check every packet',
    lines: [
      {
        say: 'Two guards check every packet. The network A C L stands at the edge of the subnet, and the security group stands at the server.',
        cap: 'Two guards check every packet. The network ACL stands at the edge of the subnet, and the security group stands at the server.',
      },
      'The security group remembers. If a request was allowed in, its answer is allowed out.',
      {
        say: 'The network A C L forgets. The answer needs a rule of its own, or it is stopped.',
        cap: 'The network ACL forgets. The answer needs a rule of its own, or it is stopped.',
      },
      {
        say: 'But only the network A C L can say no to one address.',
        cap: 'But only the network ACL can say no to one address.',
      },
    ],
  },
  {
    id: 'logs',
    title: 'The visitors’ book',
    lines: [
      'When something does not connect, open the flow logs.',
      {
        say: 'Each line says who called whom, on which port, and whether it was accepted, or rejected.',
        cap: 'Each line says who called whom, on which port, and whether it was accepted or rejected.',
      },
    ],
  },
  {
    id: 'connect',
    title: 'Joining other networks',
    lines: [
      {
        say: 'The shop opens a second V P C. Peering joins the two, with private addresses.',
        cap: 'The shop opens a second VPC. Peering joins the two, with private addresses.',
      },
      'But peering does not pass through. One is joined to two, two is joined to three, and one still cannot reach three.',
      'When there are many networks, a transit gateway becomes the hub for all of them.',
      {
        say: 'And a V P C endpoint reaches S three, without going through the internet.',
        cap: 'And a VPC endpoint reaches S3, without going through the internet.',
      },
    ],
  },
  {
    id: 'hybrid',
    title: 'Joining your own building',
    lines: [
      'The shop also has an office, with servers of its own.',
      {
        say: 'A Site-to-Site V P N builds an encrypted tunnel over the internet. It can be ready in minutes.',
        cap: 'A Site-to-Site VPN builds an encrypted tunnel over the internet. It can be ready in minutes.',
      },
      'Direct Connect is a private line. It takes weeks, and it costs more, but its speed is steady.',
      { say: 'And remember. Private does not mean encrypted.', cap: 'And remember: private does not mean encrypted.' },
    ],
  },
  {
    id: 'client',
    title: 'One person, one laptop',
    lines: [
      'Last piece. An employee works from home, with one laptop.',
      {
        say: 'Client V P N puts that laptop inside the network, so it can use private addresses.',
        cap: 'Client VPN puts that laptop inside the network, so it can use private addresses.',
      },
    ],
  },
  {
    id: 'outro',
    title: 'The whole network',
    tail: 3, // seconds of picture after the last word
    lines: [
      {
        say: 'So, remember the map. Walls: the V P C, and its subnets.',
        cap: 'So remember the map. Walls: the VPC and its subnets.',
      },
      {
        say: 'Doors: the internet gateway, and the nat gateway.',
        cap: 'Doors: the internet gateway and the NAT gateway.',
      },
      {
        say: 'Guards: the network A C L, and the security group.',
        cap: 'Guards: the network ACL and the security group.',
      },
      {
        say: 'And roads, to other networks, to your office, and to your laptop.',
        cap: 'And roads, to other networks, to your office and to your laptop.',
      },
      { say: 'That is Amazon V P C.', cap: 'That is Amazon VPC.' },
    ],
  },
];
