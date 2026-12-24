// The words of the film. say = what the voice reads, cap = what the caption shows, when the two differ.

/** The moment of the film that waits on the page as a still picture, in seconds. */
export const poster = 9.29;

export const chapters = [
  {
    id: 'intro',
    title: 'Amazon EC2 in three minutes',
    atLeast: 13.6333, // seconds: the chapter times on the page count on this length
    lines: [
      { say: 'This is Amazon E C two, in about three minutes.', cap: 'This is Amazon EC2, in about three minutes.' },
      'We will follow one small online shop, from its first server to its busiest day.',
      'Each problem it meets is one chapter of this lesson.',
    ],
  },
  {
    id: 'instance',
    title: 'An instance is a rented computer',
    lines: [
      'The shop needs a computer. Instead of buying one, it rents one from Amazon.',
      'That rented virtual machine is called an instance.',
      {
        say: 'You choose its operating system, its processor, its memory, and its disk.',
        cap: 'You choose its operating system, its processor, its memory and its disk.',
      },
      {
        say: 'The disk is an E B S volume. It sits on the network, so the data is still there after the instance stops.',
        cap: 'The disk is an EBS volume. It sits on the network, so the data is still there after the instance stops.',
      },
      'A firewall, called a security group, decides who can come in.',
      'And a start-up script, called user data, installs the web server on the very first boot.',
    ],
  },
  {
    id: 'types',
    title: 'The name tells you what you rent',
    tail: 1.3, // seconds of picture after the last word
    lines: [
      'Which computer should it rent? Read the name.',
      'M is the family.',
      { say: 'Five is the generation.', cap: '5 is the generation.' },
      { say: 'Two X large is the size.', cap: '2xlarge is the size.' },
      'T and M are balanced.',
      'C gives you more processor.',
      'R gives you more memory.',
      'And I gives you fast local storage.',
    ],
  },
  {
    id: 'pricing',
    title: 'Pay for freedom, or for commitment',
    lines: [
      'Now, the bill. On-Demand means no commitment, at the highest price.',
      {
        say: 'If the server runs all year, commit for one or three years, with a Reserved Instance or a Savings Plan, and save up to seventy-two percent.',
        cap: 'If the server runs all year, commit for one or three years with a Reserved Instance or a Savings Plan, and save up to 72%.',
      },
      {
        say: 'If the work can be interrupted, use Spot, and save up to ninety percent.',
        cap: 'If the work can be interrupted, use Spot, and save up to 90%.',
      },
      'But Amazon can take that machine back, with two minutes of warning.',
    ],
  },
  {
    id: 'ami',
    title: 'Save the server as an image',
    tail: 1.7, // seconds of picture after the last word
    lines: [
      'The shop works. Now it wants a second server, exactly the same.',
      {
        say: 'So we save the first one as an image. The name for it is, A. M. I.',
        cap: 'So we save the first one as an image. The name for it is AMI.',
      },
      'From that one image, we can launch as many identical servers as we like.',
      { say: 'And we can copy it to another region.', cap: 'And we can copy it to another Region.' },
    ],
  },
  {
    id: 'scaling',
    title: 'Grow taller, or grow wider',
    lines: [
      'The crowd grows. We can scale up, to a bigger machine.',
      'But one machine has a limit. And if it fails, the shop closes.',
      { say: 'Or, we can scale out, and add more machines.', cap: 'Or we can scale out, and add more machines.' },
      'Spread over two Availability Zones, they keep the shop open, even when one zone goes dark.',
    ],
  },
  {
    id: 'elb',
    title: 'One address in front',
    lines: [
      'There are many servers now, but customers need a single address.',
      'That is the job of the load balancer. It spreads the requests, and checks the health of every server.',
      'When one breaks, the traffic goes to the others.',
      'For websites, choose the Application Load Balancer.',
      {
        say: 'For extreme speed and a fixed I P address, the Network Load Balancer.',
        cap: 'For extreme speed and a fixed IP address, the Network Load Balancer.',
      },
      'To inspect traffic with firewalls, the Gateway Load Balancer.',
    ],
  },
  {
    id: 'asg',
    title: 'Let the servers follow the crowd',
    lines: [
      'Last problem. The crowd comes by day, and leaves at night.',
      'An Auto Scaling group adds servers when the load climbs, removes them when it falls, and replaces the ones that fail.',
      {
        say: 'You give it three numbers. A minimum, a desired capacity, and a maximum.',
        cap: 'You give it three numbers: a minimum, a desired capacity and a maximum.',
      },
    ],
  },
  {
    id: 'outro',
    title: 'The whole chain',
    tail: 3, // seconds of picture after the last word
    lines: [
      { say: 'So, remember the chain. Rent a server.', cap: 'So remember the chain. Rent a server.' },
      'Save it as an image.',
      'Copy it across zones.',
      'Put a load balancer in front.',
      'And let Auto Scaling adjust the number.',
      { say: 'That is E C two.', cap: 'That is EC2.' },
    ],
  },
];
