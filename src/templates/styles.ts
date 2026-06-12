import type { Scene } from '../engine/types';

/** Five canonical product-video styles, authored against the v2 engine types. */

export const pointfieldScene: Scene = {
    "name":  "Point Field",
    "width":  1920,
    "height":  1080,
    "duration":  8,
    "fps":  60,
    "background":  "#060607",
    "bgGradient":  {
                       "type":  "radial",
                       "from":  "#131318",
                       "to":  "#060607"
                   },
    "grain":  0.04,
    "seed":  23,
    "entities":  [
                     {
                         "id":  "field",
                         "name":  "Dot field",
                         "type":  "dotgrid",
                         "x":  960,
                         "y":  540,
                         "rows":  11,
                         "cols":  19,
                         "spacing":  96,
                         "dotRadius":  2.2,
                         "fill":  "#2E2E33",
                         "flowAmp":  8,
                         "flowSpeed":  0.4,
                         "focusX":  520,
                         "focusY":  680,
                         "focusRadius":  200,
                         "focusStrength":  48,
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.1,
                                                                      "value":  0.92,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "focusX",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  520
                                                                  },
                                                                  {
                                                                      "t":  2.8,
                                                                      "value":  1000,
                                                                      "ease":  "smooth"
                                                                  },
                                                                  {
                                                                      "t":  5.4,
                                                                      "value":  1420,
                                                                      "ease":  "smooth"
                                                                  },
                                                                  {
                                                                      "t":  8,
                                                                      "value":  520,
                                                                      "ease":  "smooth"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "focusY",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  680
                                                                  },
                                                                  {
                                                                      "t":  2.8,
                                                                      "value":  790,
                                                                      "ease":  "smooth"
                                                                  },
                                                                  {
                                                                      "t":  5.4,
                                                                      "value":  540,
                                                                      "ease":  "smooth"
                                                                  },
                                                                  {
                                                                      "t":  8,
                                                                      "value":  680,
                                                                      "ease":  "smooth"
                                                                  }
                                                              ]
                                            }
                                        ]
                     },
                     {
                         "id":  "birth-ring",
                         "name":  "Birth ring",
                         "type":  "ring",
                         "x":  520,
                         "y":  680,
                         "radius":  40,
                         "strokeWidth":  1.5,
                         "stroke":  "#F2F2F2",
                         "sweep":  0,
                         "startAngle":  -90,
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "sweep",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.2,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.2,
                                                                      "value":  360,
                                                                      "ease":  "expoInOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "radius",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.2,
                                                                      "value":  40
                                                                  },
                                                                  {
                                                                      "t":  1.6,
                                                                      "value":  120,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.2,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  0.5,
                                                                      "value":  0.55,
                                                                      "ease":  "quintOut"
                                                                  },
                                                                  {
                                                                      "t":  1.2,
                                                                      "value":  0.55
                                                                  },
                                                                  {
                                                                      "t":  2.1,
                                                                      "value":  0,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ]
                     },
                     {
                         "id":  "headline",
                         "name":  "POINT headline",
                         "type":  "dottext",
                         "x":  960,
                         "y":  470,
                         "text":  "POINT",
                         "font":  "mono",
                         "fontSize":  150,
                         "weight":  700,
                         "spacing":  11,
                         "dotRadius":  3.5,
                         "fill":  "#F2F2F2",
                         "scatter":  110,
                         "seed":  14,
                         "progress":  0,
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.7,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.2,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "progress",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.7,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.5,
                                                                      "value":  1,
                                                                      "ease":  "expoInOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.05,
                                               "speed":  0.9,
                                               "phase":  2
                                           }
                                       ]
                     },
                     {
                         "id":  "point",
                         "name":  "The point",
                         "type":  "circle",
                         "x":  520,
                         "y":  680,
                         "radius":  7,
                         "fill":  "#4D9FFF",
                         "glow":  16,
                         "glowColor":  "#4D9FFF",
                         "scale":  0,
                         "animations":  [
                                            {
                                                "property":  "scale",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.25,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  0.85,
                                                                      "value":  1,
                                                                      "ease":  "backOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "x",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  520
                                                                  },
                                                                  {
                                                                      "t":  2.8,
                                                                      "value":  1000,
                                                                      "ease":  "smooth"
                                                                  },
                                                                  {
                                                                      "t":  5.4,
                                                                      "value":  1420,
                                                                      "ease":  "smooth"
                                                                  },
                                                                  {
                                                                      "t":  8,
                                                                      "value":  520,
                                                                      "ease":  "smooth"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "y",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  680
                                                                  },
                                                                  {
                                                                      "t":  2.8,
                                                                      "value":  790,
                                                                      "ease":  "smooth"
                                                                  },
                                                                  {
                                                                      "t":  5.4,
                                                                      "value":  540,
                                                                      "ease":  "smooth"
                                                                  },
                                                                  {
                                                                      "t":  8,
                                                                      "value":  680,
                                                                      "ease":  "smooth"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "scale",
                                               "amount":  0.12,
                                               "speed":  1.7,
                                               "phase":  0.5
                                           }
                                       ]
                     },
                     {
                         "id":  "caption",
                         "name":  "Caption",
                         "type":  "text",
                         "x":  180,
                         "y":  960,
                         "text":  "point field — 001",
                         "font":  "mono",
                         "fontSize":  24,
                         "weight":  400,
                         "letterSpacing":  4,
                         "align":  "left",
                         "fill":  "#6E6E73",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.7,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  3.4,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ]
                     }
                 ]
};

export const auroraScene: Scene = {
    "name":  "Northlight",
    "width":  1920,
    "height":  1080,
    "duration":  8,
    "fps":  60,
    "background":  "#03040A",
    "bgGradient":  {
                       "type":  "radial",
                       "from":  "#0A0E1E",
                       "to":  "#03040A"
                   },
    "grain":  0.04,
    "seed":  42,
    "entities":  [
                     {
                         "id":  "aurora-main",
                         "name":  "Aurora field",
                         "type":  "aurora",
                         "x":  960,
                         "y":  540,
                         "w":  1920,
                         "h":  1080,
                         "colors":  [
                                        "#1E6FD9",
                                        "#14B8A6",
                                        "#0A2E6E",
                                        "#FF7A59"
                                    ],
                         "blobs":  6,
                         "spread":  620,
                         "speed":  0.45,
                         "blend":  "screen",
                         "opacity":  0,
                         "scale":  1.08,
                         "seed":  12,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2,
                                                                      "value":  0.9,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "scale",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  1.08
                                                                  },
                                                                  {
                                                                      "t":  3.2,
                                                                      "value":  1,
                                                                      "ease":  "quintInOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.05,
                                               "speed":  0.32,
                                               "phase":  0.7
                                           }
                                       ]
                     },
                     {
                         "id":  "aurora-depth",
                         "name":  "Depth glow",
                         "type":  "aurora",
                         "x":  1200,
                         "y":  660,
                         "w":  1400,
                         "h":  900,
                         "colors":  [
                                        "#0A2E6E",
                                        "#14B8A6",
                                        "#1E6FD9"
                                    ],
                         "blobs":  4,
                         "spread":  480,
                         "speed":  0.35,
                         "blend":  "screen",
                         "opacity":  0,
                         "seed":  27,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.5,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.6,
                                                                      "value":  0.4,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "drift",
                                               "ampX":  42,
                                               "ampY":  30,
                                               "speed":  0.16,
                                               "phase":  2.4
                                           },
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.07,
                                               "speed":  0.26,
                                               "phase":  4.1
                                           }
                                       ]
                     },
                     {
                         "id":  "eyebrow",
                         "name":  "Eyebrow caption",
                         "type":  "text",
                         "x":  204,
                         "y":  524,
                         "text":  "LIVING GRADIENT — 003",
                         "font":  "mono",
                         "fontSize":  24,
                         "weight":  400,
                         "letterSpacing":  6,
                         "align":  "left",
                         "fill":  "#8FA3C8",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  1.8,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.5,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "x",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  1.8,
                                                                      "value":  184
                                                                  },
                                                                  {
                                                                      "t":  2.5,
                                                                      "value":  204,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "drift",
                                               "ampX":  0,
                                               "ampY":  2.5,
                                               "speed":  0.22,
                                               "phase":  1.3
                                           }
                                       ]
                     },
                     {
                         "id":  "headline",
                         "name":  "Headline",
                         "type":  "text",
                         "x":  196,
                         "y":  644,
                         "text":  "Light in motion",
                         "font":  "sans",
                         "fontSize":  116,
                         "weight":  700,
                         "letterSpacing":  -2,
                         "align":  "left",
                         "fill":  "#F5F7FA",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.2,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  3.1,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "y",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.2,
                                                                      "value":  680
                                                                  },
                                                                  {
                                                                      "t":  3.1,
                                                                      "value":  644,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "drift",
                                               "ampX":  0,
                                               "ampY":  3,
                                               "speed":  0.2,
                                               "phase":  3.6
                                           }
                                       ]
                     },
                     {
                         "id":  "accent-rule",
                         "name":  "Coral rule",
                         "type":  "line",
                         "x":  204,
                         "y":  726,
                         "x2":  448,
                         "y2":  726,
                         "stroke":  "#FF7A59",
                         "strokeWidth":  3,
                         "glow":  10,
                         "glowColor":  "#FF7A59",
                         "progress":  0,
                         "animations":  [
                                            {
                                                "property":  "progress",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.9,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  3.7,
                                                                      "value":  1,
                                                                      "ease":  "expoOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.08,
                                               "speed":  0.5,
                                               "phase":  5.2
                                           }
                                       ]
                     }
                 ]
};

export const presenceScene: Scene = {
    "name":  "Attuned",
    "width":  1920,
    "height":  1080,
    "duration":  8,
    "fps":  60,
    "background":  "#060607",
    "bgGradient":  {
                       "type":  "radial",
                       "from":  "#10121A",
                       "to":  "#060607"
                   },
    "grain":  0.04,
    "seed":  19,
    "entities":  [
                     {
                         "id":  "motes",
                         "name":  "Rising motes",
                         "type":  "particles",
                         "x":  960,
                         "y":  540,
                         "count":  70,
                         "spread":  900,
                         "sizeMin":  1,
                         "sizeMax":  2.4,
                         "speed":  11,
                         "direction":  -90,
                         "fill":  "#8A8F98",
                         "opacity":  0,
                         "seed":  41,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.6,
                                                                      "value":  0.38,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ]
                     },
                     {
                         "id":  "orbit-ring",
                         "name":  "Orbit ring",
                         "type":  "ring",
                         "x":  960,
                         "y":  500,
                         "radius":  246,
                         "strokeWidth":  1.5,
                         "stroke":  "#6E6E73",
                         "fill":  "none",
                         "opacity":  0.5,
                         "sweep":  0,
                         "startAngle":  -90,
                         "animations":  [
                                            {
                                                "property":  "sweep",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.7,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.6,
                                                                      "value":  360,
                                                                      "ease":  "expoInOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "spin",
                                               "speed":  5
                                           }
                                       ]
                     },
                     {
                         "id":  "voice-orb",
                         "name":  "Voice orb",
                         "type":  "orb",
                         "x":  960,
                         "y":  500,
                         "radius":  145,
                         "fill":  "#4D9FFF",
                         "glowColor":  "#A9CDFF",
                         "aura":  150,
                         "wobble":  0.05,
                         "detail":  10,
                         "speed":  0.6,
                         "scale":  0,
                         "animations":  [
                                            {
                                                "property":  "scale",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.15,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.55,
                                                                      "value":  1,
                                                                      "ease":  "quintInOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "scale",
                                               "amount":  0.07,
                                               "speed":  1.2,
                                               "phase":  0.7
                                           },
                                           {
                                               "kind":  "drift",
                                               "ampX":  3,
                                               "ampY":  5,
                                               "speed":  0.3,
                                               "phase":  2.6
                                           }
                                       ]
                     },
                     {
                         "id":  "ring-spark",
                         "name":  "Ring spark",
                         "type":  "circle",
                         "x":  960,
                         "y":  500,
                         "radius":  5,
                         "fill":  "#A9CDFF",
                         "glow":  12,
                         "glowColor":  "#A9CDFF",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.3,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.8,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "orbit",
                                               "radius":  246,
                                               "speed":  0.7854,
                                               "phase":  -1.5708
                                           }
                                       ]
                     },
                     {
                         "id":  "status-word",
                         "name":  "Status word",
                         "type":  "text",
                         "x":  960,
                         "y":  860,
                         "text":  "ATTUNED",
                         "font":  "mono",
                         "fontSize":  30,
                         "weight":  500,
                         "letterSpacing":  12,
                         "align":  "center",
                         "fill":  "#8A8F98",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.7,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  3.4,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "y",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.7,
                                                                      "value":  884
                                                                  },
                                                                  {
                                                                      "t":  3.4,
                                                                      "value":  860,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.05,
                                               "speed":  0.9,
                                               "phase":  4.2
                                           }
                                       ]
                     }
                 ]
};

export const glassworkScene: Scene = {
    "name":  "Glass Launch",
    "width":  1920,
    "height":  1080,
    "duration":  8,
    "fps":  60,
    "background":  "#0A0A0E",
    "bgGradient":  {
                       "type":  "radial",
                       "from":  "#12121A",
                       "to":  "#0A0A0E"
                   },
    "grain":  0.04,
    "seed":  47,
    "entities":  [
                     {
                         "id":  "panel-back",
                         "name":  "Glass panel — back",
                         "type":  "glass",
                         "x":  1270,
                         "y":  500,
                         "w":  720,
                         "h":  440,
                         "cornerRadius":  22,
                         "borderFrom":  "#8A8AFF",
                         "borderTo":  "#26262E",
                         "strokeWidth":  1.5,
                         "shine":  -0.3,
                         "shineWidth":  0.26,
                         "scale":  0.94,
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "scale",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.2,
                                                                      "value":  0.94
                                                                  },
                                                                  {
                                                                      "t":  1.4,
                                                                      "value":  1,
                                                                      "ease":  "quintInOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.2,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.4,
                                                                      "value":  0.9,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "shine",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  -0.3
                                                                  },
                                                                  {
                                                                      "t":  3.1,
                                                                      "value":  -0.3
                                                                  },
                                                                  {
                                                                      "t":  4.5,
                                                                      "value":  1.3,
                                                                      "ease":  "quintInOut"
                                                                  },
                                                                  {
                                                                      "t":  4.55,
                                                                      "value":  -0.3,
                                                                      "ease":  "linear"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "drift",
                                               "ampX":  5,
                                               "ampY":  7,
                                               "speed":  0.28,
                                               "phase":  0.7
                                           }
                                       ]
                     },
                     {
                         "id":  "panel-front",
                         "name":  "Glass panel — front",
                         "type":  "glass",
                         "x":  1460,
                         "y":  660,
                         "w":  440,
                         "h":  270,
                         "cornerRadius":  18,
                         "borderFrom":  "#8A8AFF",
                         "borderTo":  "#26262E",
                         "strokeWidth":  1.5,
                         "shine":  -0.3,
                         "shineWidth":  0.2,
                         "scale":  0.92,
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "scale",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.55,
                                                                      "value":  0.92
                                                                  },
                                                                  {
                                                                      "t":  1.75,
                                                                      "value":  1,
                                                                      "ease":  "quintInOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.55,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.75,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "shine",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  -0.3
                                                                  },
                                                                  {
                                                                      "t":  2.4,
                                                                      "value":  -0.3
                                                                  },
                                                                  {
                                                                      "t":  3.8,
                                                                      "value":  1.3,
                                                                      "ease":  "quintInOut"
                                                                  },
                                                                  {
                                                                      "t":  3.85,
                                                                      "value":  -0.3,
                                                                      "ease":  "linear"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "drift",
                                               "ampX":  7,
                                               "ampY":  9,
                                               "speed":  0.34,
                                               "phase":  2.4
                                           }
                                       ]
                     },
                     {
                         "id":  "panel-label",
                         "name":  "Panel label",
                         "type":  "text",
                         "x":  1460,
                         "y":  668,
                         "text":  "cmd + k",
                         "font":  "mono",
                         "fontSize":  26,
                         "weight":  500,
                         "letterSpacing":  6,
                         "align":  "center",
                         "fill":  "#8A8AFF",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.1,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.7,
                                                                      "value":  0.9,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "drift",
                                               "ampX":  7,
                                               "ampY":  9,
                                               "speed":  0.34,
                                               "phase":  2.4
                                           }
                                       ]
                     },
                     {
                         "id":  "accent-dot",
                         "name":  "Accent glow dot",
                         "type":  "circle",
                         "x":  1240,
                         "y":  525,
                         "radius":  5,
                         "fill":  "#8A8AFF",
                         "glow":  14,
                         "glowColor":  "#8A8AFF",
                         "scale":  0,
                         "animations":  [
                                            {
                                                "property":  "scale",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  1.8,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.3,
                                                                      "value":  1,
                                                                      "ease":  "backOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "drift",
                                               "ampX":  7,
                                               "ampY":  9,
                                               "speed":  0.34,
                                               "phase":  2.4
                                           },
                                           {
                                               "kind":  "pulse",
                                               "property":  "scale",
                                               "amount":  0.14,
                                               "speed":  1.3,
                                               "phase":  0.5
                                           }
                                       ]
                     },
                     {
                         "id":  "headline",
                         "name":  "Headline",
                         "type":  "text",
                         "x":  204,
                         "y":  470,
                         "text":  "Built for focus",
                         "font":  "sans",
                         "fontSize":  88,
                         "weight":  600,
                         "letterSpacing":  0,
                         "align":  "left",
                         "fill":  "#F4F4F6",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  1.1,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.9,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "x",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  1.1,
                                                                      "value":  172
                                                                  },
                                                                  {
                                                                      "t":  1.9,
                                                                      "value":  204,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.03,
                                               "speed":  0.45,
                                               "phase":  1.1
                                           }
                                       ]
                     },
                     {
                         "id":  "caption",
                         "name":  "Mono caption",
                         "type":  "text",
                         "x":  206,
                         "y":  560,
                         "text":  "public beta — 06.2026",
                         "font":  "mono",
                         "fontSize":  24,
                         "weight":  400,
                         "letterSpacing":  4,
                         "align":  "left",
                         "fill":  "#6E6E76",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  1.5,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.2,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.05,
                                               "speed":  0.55,
                                               "phase":  3.7
                                           }
                                       ]
                     }
                 ]
};

export const blueprintScene: Scene = {
    "name":  "Blueprint 01",
    "width":  1920,
    "height":  1080,
    "duration":  8,
    "fps":  60,
    "background":  "#0A0A0B",
    "grain":  0.04,
    "seed":  42,
    "entities":  [
                     {
                         "id":  "bp-grid",
                         "name":  "Blueprint grid",
                         "type":  "linegrid",
                         "x":  960,
                         "y":  540,
                         "w":  1920,
                         "h":  1080,
                         "spacing":  120,
                         "stroke":  "#2E2E33",
                         "strokeWidth":  1,
                         "dash":  4,
                         "gap":  6,
                         "ticks":  true,
                         "tickSize":  5,
                         "opacity":  0.85,
                         "progress":  0,
                         "animations":  [
                                            {
                                                "property":  "progress",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2,
                                                                      "value":  1,
                                                                      "ease":  "expoInOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.05,
                                               "speed":  0.35,
                                               "phase":  2
                                           }
                                       ]
                     },
                     {
                         "id":  "schematic-ring",
                         "name":  "Marching dash ring",
                         "type":  "ring",
                         "x":  720,
                         "y":  480,
                         "radius":  240,
                         "strokeWidth":  1.5,
                         "stroke":  "#F2F2F2",
                         "fill":  "none",
                         "sweep":  360,
                         "startAngle":  -90,
                         "dash":  4,
                         "gap":  6,
                         "dashOffset":  0,
                         "opacity":  0,
                         "scale":  0.92,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.9,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.8,
                                                                      "value":  0.55,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "scale",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0.9,
                                                                      "value":  0.92
                                                                  },
                                                                  {
                                                                      "t":  2,
                                                                      "value":  1,
                                                                      "ease":  "quintInOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "dashOffset",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  8,
                                                                      "value":  200,
                                                                      "ease":  "linear"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "scale",
                                               "amount":  0.02,
                                               "speed":  0.5,
                                               "phase":  0.7
                                           }
                                       ]
                     },
                     {
                         "id":  "schematic-diamond",
                         "name":  "Schematic trace",
                         "type":  "polyline",
                         "x":  720,
                         "y":  480,
                         "points":  [
                                        720,
                                        240,
                                        960,
                                        480,
                                        720,
                                        720,
                                        480,
                                        480,
                                        720,
                                        240
                                    ],
                         "closed":  false,
                         "smooth":  false,
                         "stroke":  "#F2F2F2",
                         "strokeWidth":  2,
                         "fill":  "none",
                         "opacity":  0,
                         "progress":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  1.3,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  1.6,
                                                                      "value":  0.9,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "progress",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  1.3,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.9,
                                                                      "value":  1,
                                                                      "ease":  "expoInOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "opacity",
                                               "amount":  0.07,
                                               "speed":  0.6,
                                               "phase":  1.8
                                           }
                                       ]
                     },
                     {
                         "id":  "core-node",
                         "name":  "Core node",
                         "type":  "circle",
                         "x":  720,
                         "y":  480,
                         "radius":  7,
                         "fill":  "#4D9FFF",
                         "glow":  12,
                         "glowColor":  "#4D9FFF",
                         "scale":  0,
                         "animations":  [
                                            {
                                                "property":  "scale",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.8,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  3.3,
                                                                      "value":  1,
                                                                      "ease":  "backOut"
                                                                  }
                                                              ]
                                            }
                                        ],
                         "behaviors":  [
                                           {
                                               "kind":  "pulse",
                                               "property":  "scale",
                                               "amount":  0.12,
                                               "speed":  1.5,
                                               "phase":  0.3
                                           }
                                       ]
                     },
                     {
                         "id":  "headline",
                         "name":  "Typewriter headline",
                         "type":  "text",
                         "x":  1200,
                         "y":  360,
                         "text":  "BLUEPRINT_01",
                         "font":  "mono",
                         "fontSize":  64,
                         "weight":  600,
                         "letterSpacing":  6,
                         "align":  "left",
                         "fill":  "#F2F2F2",
                         "opacity":  0,
                         "progress":  0,
                         "cursor":  true,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.2,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  2.4,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "progress",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  2.4,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  3.8,
                                                                      "value":  1,
                                                                      "ease":  "linear"
                                                                  }
                                                              ]
                                            }
                                        ]
                     },
                     {
                         "id":  "headline-rule",
                         "name":  "Dashed rule",
                         "type":  "line",
                         "x":  1200,
                         "y":  480,
                         "x2":  1560,
                         "y2":  480,
                         "stroke":  "#6E6E73",
                         "strokeWidth":  1.5,
                         "dash":  4,
                         "gap":  6,
                         "dashOffset":  0,
                         "progress":  0,
                         "animations":  [
                                            {
                                                "property":  "progress",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  3.3,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  4,
                                                                      "value":  1,
                                                                      "ease":  "expoOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "dashOffset",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  0,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  8,
                                                                      "value":  -80,
                                                                      "ease":  "linear"
                                                                  }
                                                              ]
                                            }
                                        ]
                     },
                     {
                         "id":  "caption",
                         "name":  "Caption",
                         "type":  "text",
                         "x":  1200,
                         "y":  600,
                         "text":  "wireframe study / rev 03",
                         "font":  "mono",
                         "fontSize":  24,
                         "weight":  400,
                         "letterSpacing":  4,
                         "align":  "left",
                         "fill":  "#6E6E73",
                         "opacity":  0,
                         "animations":  [
                                            {
                                                "property":  "opacity",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  3.9,
                                                                      "value":  0
                                                                  },
                                                                  {
                                                                      "t":  4.5,
                                                                      "value":  1,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            },
                                            {
                                                "property":  "x",
                                                "keyframes":  [
                                                                  {
                                                                      "t":  3.9,
                                                                      "value":  1216
                                                                  },
                                                                  {
                                                                      "t":  4.5,
                                                                      "value":  1200,
                                                                      "ease":  "quintOut"
                                                                  }
                                                              ]
                                            }
                                        ]
                     }
                 ]
};

