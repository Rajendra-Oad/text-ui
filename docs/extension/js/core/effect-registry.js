(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  // Centralized Native Effect Registry (Section 2.1).
  // Never assumes English display names or hardcoded property indices alone;
  // stores stable IDs + matchName candidates + displayName aliases + runtime discovery state.
  var EFFECT_DEFINITIONS = {
    gaussianBlur: {
      id: 'gaussianBlur',
      displayName: 'Gaussian Blur',
      category: 'blur',
      performanceCost: 'moderate',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Gaussian Blur 2', 'AE.ADBE Gaussian Blur', 'AE.ADBE Fast Blur'],
          displayNames: ['Gaussian Blur', 'Fast Blur'],
          insertionStrategy: 'qe.addVideoEffect(resolvedName) then verify via TrackItem.components',
          verificationStrategy: 'Confirm new component matches matchName/displayName, locate Blurriness property, check keyframe count & timestamp tolerance',
          rollbackStrategy: 'Restore pre-apply keys/values; if inserted in same transaction attempt QE removal or report manual effect removal required',
          properties: {
            blurriness: {
              id: 'blurriness',
              matchNames: ['AE.ADBE Gaussian Blur 2-0001', 'ADBE Gaussian Blur 2-0001', 'AE.ADBE Gaussian Blur-0001', 'AE.ADBE Fast Blur-0001'],
              aliases: ['Blurriness', 'Blur'],
              type: 'scalar',
              min: 0,
              max: 3000,
              defaultValue: 0,
              keyframeSupport: true
            },
            repeatEdgePixels: {
              id: 'repeatEdgePixels',
              matchNames: ['AE.ADBE Gaussian Blur 2-0003', 'ADBE Gaussian Blur 2-0003'],
              aliases: ['Repeat Edge Pixels'],
              type: 'bool',
              min: 0,
              max: 1,
              defaultValue: 1,
              keyframeSupport: false
            }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Gaussian Blur 2', 'ADBE Gaussian Blur'],
          displayNames: ['Gaussian Blur'],
          insertionStrategy: 'layer.property("ADBE Effect Parade").addProperty(matchName) after canAddProperty check inside undo group',
          verificationStrategy: 'Verify property instance in ADBE Effect Parade and read back ADBE Gaussian Blur 2-0001 keyframes',
          rollbackStrategy: 'Restore snapshot keys/values or remove newly inserted effect property by matchIndex/name',
          properties: {
            blurriness: {
              id: 'blurriness',
              matchNames: ['ADBE Gaussian Blur 2-0001', 'ADBE Gaussian Blur-0001'],
              aliases: ['Blurriness'],
              type: 'scalar',
              min: 0,
              max: 3000,
              defaultValue: 0,
              keyframeSupport: true
            },
            repeatEdgePixels: {
              id: 'repeatEdgePixels',
              matchNames: ['ADBE Gaussian Blur 2-0003'],
              aliases: ['Repeat Edge Pixels'],
              type: 'bool',
              min: 0,
              max: 1,
              defaultValue: 1,
              keyframeSupport: false
            }
          }
        }
      }
    },

    directionalBlur: {
      id: 'directionalBlur',
      displayName: 'Directional Blur',
      category: 'blur',
      performanceCost: 'moderate',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Motion Blur', 'AE.ADBE Directional Blur'],
          displayNames: ['Directional Blur'],
          insertionStrategy: 'qe.addVideoEffect("Directional Blur") with matchName verification via clip.components',
          verificationStrategy: 'Confirm Direction + Blur Length properties exist and keyframe readback matches expected count and values',
          rollbackStrategy: 'Restore property keys/values; attempt removal of newly inserted component or report partial rollback',
          properties: {
            direction: {
              id: 'direction',
              matchNames: ['AE.ADBE Motion Blur-0001', 'ADBE Motion Blur-0001'],
              aliases: ['Direction', 'Angle'],
              type: 'angle',
              min: -32768,
              max: 32768,
              defaultValue: 90,
              keyframeSupport: true
            },
            blurLength: {
              id: 'blurLength',
              matchNames: ['AE.ADBE Motion Blur-0002', 'ADBE Motion Blur-0002'],
              aliases: ['Blur Length', 'Length'],
              type: 'scalar',
              min: 0,
              max: 1000,
              defaultValue: 0,
              keyframeSupport: true
            }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Motion Blur'],
          displayNames: ['Directional Blur'],
          insertionStrategy: 'ADBE Effect Parade -> canAddProperty("ADBE Motion Blur") -> addProperty',
          verificationStrategy: 'Read back ADBE Motion Blur-0001 and ADBE Motion Blur-0002 keyframes',
          rollbackStrategy: 'Restore snapshot or remove effect property from ADBE Effect Parade',
          properties: {
            direction: {
              id: 'direction',
              matchNames: ['ADBE Motion Blur-0001'],
              aliases: ['Direction'],
              type: 'angle',
              min: -32768,
              max: 32768,
              defaultValue: 90,
              keyframeSupport: true
            },
            blurLength: {
              id: 'blurLength',
              matchNames: ['ADBE Motion Blur-0002'],
              aliases: ['Blur Length'],
              type: 'scalar',
              min: 0,
              max: 1000,
              defaultValue: 0,
              keyframeSupport: true
            }
          }
        }
      }
    },

    radialBlur: {
      id: 'radialBlur',
      displayName: 'Radial Blur',
      category: 'blur',
      performanceCost: 'heavy',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Radial Blur'],
          displayNames: ['Radial Blur'],
          insertionStrategy: 'Discover via qe.project.getVideoEffectList() (Note: CPU-heavy; optional in Premiere)',
          verificationStrategy: 'Verify Amount parameter keyframe count and coordinates',
          rollbackStrategy: 'Restore snapshot or remove inserted component / report manual removal',
          properties: {
            amount: {
              id: 'amount',
              matchNames: ['AE.ADBE Radial Blur-0001', 'ADBE Radial Blur-0001'],
              aliases: ['Amount'],
              type: 'scalar',
              min: 0,
              max: 100,
              defaultValue: 10,
              keyframeSupport: true
            },
            center: {
              id: 'center',
              matchNames: ['AE.ADBE Radial Blur-0002', 'ADBE Radial Blur-0002'],
              aliases: ['Center'],
              type: 'point2d',
              min: [0, 0],
              max: [1, 1],
              defaultValue: [0.5, 0.5],
              normalized: true,
              keyframeSupport: true
            }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Radial Blur'],
          displayNames: ['Radial Blur'],
          insertionStrategy: 'ADBE Effect Parade -> addProperty("ADBE Radial Blur")',
          verificationStrategy: 'Verify Amount & Center properties and keyframe counts',
          rollbackStrategy: 'Remove newly added effect property inside undo or explicit cleanup',
          properties: {
            amount: {
              id: 'amount',
              matchNames: ['ADBE Radial Blur-0001'],
              aliases: ['Amount'],
              type: 'scalar',
              min: 0,
              max: 100,
              defaultValue: 10,
              keyframeSupport: true
            },
            center: {
              id: 'center',
              matchNames: ['ADBE Radial Blur-0002'],
              aliases: ['Center'],
              type: 'point2d',
              defaultValue: [960, 540],
              keyframeSupport: true
            }
          }
        }
      }
    },

    transform: {
      id: 'transform',
      displayName: 'Transform',
      category: 'transform',
      performanceCost: 'lightweight',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Geometry2', 'AE.ADBE Transform'],
          displayNames: ['Transform'],
          insertionStrategy: 'Insert ABOVE Crop/Mask effects via QE so pixel offset occurs prior to stationary clipping',
          verificationStrategy: 'Resolve resting Position coordinate system (pixel vs normalized) before writing delta keyframes and verifying timestamps',
          rollbackStrategy: 'Restore resting Position/Scale/Rotation or attempt removal of inserted Transform effect',
          properties: {
            anchorPoint: {
              id: 'anchorPoint',
              matchNames: ['AE.ADBE Geometry2-0001', 'ADBE Geometry2-0001'],
              aliases: ['Anchor Point'],
              type: 'point2d',
              defaultValue: [960, 540],
              keyframeSupport: true
            },
            position: {
              id: 'position',
              matchNames: ['AE.ADBE Geometry2-0002', 'ADBE Geometry2-0002'],
              aliases: ['Position'],
              type: 'point2d',
              defaultValue: [960, 540],
              keyframeSupport: true
            },
            uniformScale: {
              id: 'uniformScale',
              matchNames: ['AE.ADBE Geometry2-0003', 'ADBE Geometry2-0003'],
              aliases: ['Uniform Scale'],
              type: 'bool',
              min: 0,
              max: 1,
              defaultValue: 1,
              keyframeSupport: false
            },
            scaleHeight: {
              id: 'scaleHeight',
              matchNames: ['AE.ADBE Geometry2-0004', 'ADBE Geometry2-0004'],
              aliases: ['Scale Height', 'Scale'],
              type: 'scalar',
              min: 0,
              max: 10000,
              defaultValue: 100,
              keyframeSupport: true
            },
            scaleWidth: {
              id: 'scaleWidth',
              matchNames: ['AE.ADBE Geometry2-0005', 'ADBE Geometry2-0005'],
              aliases: ['Scale Width'],
              type: 'scalar',
              min: 0,
              max: 10000,
              defaultValue: 100,
              keyframeSupport: true
            },
            rotation: {
              id: 'rotation',
              matchNames: ['AE.ADBE Geometry2-0007', 'ADBE Geometry2-0007'],
              aliases: ['Rotation'],
              type: 'angle',
              min: -32768,
              max: 32768,
              defaultValue: 0,
              keyframeSupport: true
            },
            opacity: {
              id: 'opacity',
              matchNames: ['AE.ADBE Geometry2-0008', 'ADBE Geometry2-0008'],
              aliases: ['Opacity'],
              type: 'scalar',
              min: 0,
              max: 100,
              defaultValue: 100,
              keyframeSupport: true
            }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Geometry2'],
          displayNames: ['Transform'],
          insertionStrategy: 'ADBE Effect Parade -> addProperty("ADBE Geometry2")',
          verificationStrategy: 'Read back Transform property values and keyframes',
          rollbackStrategy: 'Remove ADBE Geometry2 property or restore snapshot',
          properties: {
            anchorPoint: { id: 'anchorPoint', matchNames: ['ADBE Geometry2-0001'], aliases: ['Anchor Point'], type: 'point2d', defaultValue: [960, 540], keyframeSupport: true },
            position: { id: 'position', matchNames: ['ADBE Geometry2-0002'], aliases: ['Position'], type: 'point2d', defaultValue: [960, 540], keyframeSupport: true },
            scaleHeight: { id: 'scaleHeight', matchNames: ['ADBE Geometry2-0004'], aliases: ['Scale Height'], type: 'scalar', min: 0, max: 10000, defaultValue: 100, keyframeSupport: true },
            rotation: { id: 'rotation', matchNames: ['ADBE Geometry2-0007'], aliases: ['Rotation'], type: 'angle', min: -32768, max: 32768, defaultValue: 0, keyframeSupport: true },
            opacity: { id: 'opacity', matchNames: ['ADBE Geometry2-0008'], aliases: ['Opacity'], type: 'scalar', min: 0, max: 100, defaultValue: 100, keyframeSupport: true }
          }
        }
      }
    },

    crop: {
      id: 'crop',
      displayName: 'Crop',
      category: 'mask',
      performanceCost: 'lightweight',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Crop', 'PR.ADBE Crop'],
          displayNames: ['Crop'],
          insertionStrategy: 'Insert AFTER Transform effect so clipping boundary stays stationary relative to clip frame',
          verificationStrategy: 'Verify Left/Top/Right/Bottom (0..100%) and Edge Feather property write/keyframe readback',
          rollbackStrategy: 'Reset crop percentages to snapshot values and attempt removal of inserted Crop component',
          properties: {
            left: { id: 'left', matchNames: ['AE.ADBE Crop-0001', 'ADBE Crop-0001'], aliases: ['Left'], type: 'scalar', min: 0, max: 100, defaultValue: 0, keyframeSupport: true },
            top: { id: 'top', matchNames: ['AE.ADBE Crop-0002', 'ADBE Crop-0002'], aliases: ['Top'], type: 'scalar', min: 0, max: 100, defaultValue: 0, keyframeSupport: true },
            right: { id: 'right', matchNames: ['AE.ADBE Crop-0003', 'ADBE Crop-0003'], aliases: ['Right'], type: 'scalar', min: 0, max: 100, defaultValue: 0, keyframeSupport: true },
            bottom: { id: 'bottom', matchNames: ['AE.ADBE Crop-0004', 'ADBE Crop-0004'], aliases: ['Bottom'], type: 'scalar', min: 0, max: 100, defaultValue: 0, keyframeSupport: true },
            edgeFeather: { id: 'edgeFeather', matchNames: ['AE.ADBE Crop-0005', 'ADBE Crop-0005'], aliases: ['Edge Feather', 'Feather'], type: 'scalar', min: 0, max: 200, defaultValue: 0, keyframeSupport: true }
          }
        },
        AEFT: {
          supported: false,
          requiresQEInsertion: false,
          matchNames: [],
          displayNames: ['Crop'],
          insertionStrategy: 'After Effects uses native ADBE Mask Atom (ADBE Mask Parade) for bounds-accurate stationary clipping rather than Crop effect',
          verificationStrategy: 'Verify native ADBE Mask Atom shape & feather instead',
          rollbackStrategy: 'Remove ADBE Mask Atom',
          properties: {}
        }
      }
    },

    linearWipe: {
      id: 'linearWipe',
      displayName: 'Linear Wipe',
      category: 'mask',
      performanceCost: 'lightweight',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Linear Wipe'],
          displayNames: ['Linear Wipe'],
          insertionStrategy: 'QE addVideoEffect("Linear Wipe") after Transform when soft single-edge wipe feather is needed',
          verificationStrategy: 'Verify Transition Completion, Wipe Angle, and Feather keyframe readback',
          rollbackStrategy: 'Restore snapshot values and remove effect where supported',
          properties: {
            completion: { id: 'completion', matchNames: ['AE.ADBE Linear Wipe-0001', 'ADBE Linear Wipe-0001'], aliases: ['Transition Completion', 'Completion'], type: 'scalar', min: 0, max: 100, defaultValue: 0, keyframeSupport: true },
            wipeAngle: { id: 'wipeAngle', matchNames: ['AE.ADBE Linear Wipe-0002', 'ADBE Linear Wipe-0002'], aliases: ['Wipe Angle', 'Angle'], type: 'angle', min: -32768, max: 32768, defaultValue: 90, keyframeSupport: true },
            feather: { id: 'feather', matchNames: ['AE.ADBE Linear Wipe-0003', 'ADBE Linear Wipe-0003'], aliases: ['Feather'], type: 'scalar', min: 0, max: 1000, defaultValue: 0, keyframeSupport: true }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Linear Wipe'],
          displayNames: ['Linear Wipe'],
          insertionStrategy: 'ADBE Effect Parade -> addProperty("ADBE Linear Wipe")',
          verificationStrategy: 'Verify ADBE Linear Wipe-0001/0002/0003 property values & keyframes',
          rollbackStrategy: 'Remove effect property on failure',
          properties: {
            completion: { id: 'completion', matchNames: ['ADBE Linear Wipe-0001'], aliases: ['Transition Completion'], type: 'scalar', min: 0, max: 100, defaultValue: 0, keyframeSupport: true },
            wipeAngle: { id: 'wipeAngle', matchNames: ['ADBE Linear Wipe-0002'], aliases: ['Wipe Angle'], type: 'angle', min: -32768, max: 32768, defaultValue: 90, keyframeSupport: true },
            feather: { id: 'feather', matchNames: ['ADBE Linear Wipe-0003'], aliases: ['Feather'], type: 'scalar', min: 0, max: 1000, defaultValue: 0, keyframeSupport: true }
          }
        }
      }
    },

    dropShadow: {
      id: 'dropShadow',
      displayName: 'Drop Shadow',
      category: 'stylize',
      performanceCost: 'moderate',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Drop Shadow'],
          displayNames: ['Drop Shadow'],
          insertionStrategy: 'Discover availability via QE; resolve Opacity/Distance/Softness dynamically',
          verificationStrategy: 'Read back shadow color, opacity, direction, distance, softness',
          rollbackStrategy: 'Restore snapshot or remove effect',
          properties: {
            shadowColor: { id: 'shadowColor', matchNames: ['AE.ADBE Drop Shadow-0001'], aliases: ['Shadow Color'], type: 'color', defaultValue: '#000000', keyframeSupport: true },
            opacity: { id: 'opacity', matchNames: ['AE.ADBE Drop Shadow-0002'], aliases: ['Opacity'], type: 'scalar', min: 0, max: 255, defaultValue: 128, keyframeSupport: true },
            direction: { id: 'direction', matchNames: ['AE.ADBE Drop Shadow-0003'], aliases: ['Direction'], type: 'angle', min: -32768, max: 32768, defaultValue: 135, keyframeSupport: true },
            distance: { id: 'distance', matchNames: ['AE.ADBE Drop Shadow-0004'], aliases: ['Distance'], type: 'scalar', min: 0, max: 1000, defaultValue: 5, keyframeSupport: true },
            softness: { id: 'softness', matchNames: ['AE.ADBE Drop Shadow-0005'], aliases: ['Softness'], type: 'scalar', min: 0, max: 1000, defaultValue: 0, keyframeSupport: true }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Drop Shadow'],
          displayNames: ['Drop Shadow'],
          insertionStrategy: 'ADBE Effect Parade -> addProperty("ADBE Drop Shadow")',
          verificationStrategy: 'Read back ADBE Drop Shadow-0001..0005',
          rollbackStrategy: 'Remove effect property on failure',
          properties: {
            shadowColor: { id: 'shadowColor', matchNames: ['ADBE Drop Shadow-0001'], aliases: ['Shadow Color'], type: 'color', defaultValue: '#000000', keyframeSupport: true },
            opacity: { id: 'opacity', matchNames: ['ADBE Drop Shadow-0002'], aliases: ['Opacity'], type: 'scalar', min: 0, max: 255, defaultValue: 128, keyframeSupport: true },
            direction: { id: 'direction', matchNames: ['ADBE Drop Shadow-0003'], aliases: ['Direction'], type: 'angle', min: -32768, max: 32768, defaultValue: 135, keyframeSupport: true },
            distance: { id: 'distance', matchNames: ['ADBE Drop Shadow-0004'], aliases: ['Distance'], type: 'scalar', min: 0, max: 1000, defaultValue: 5, keyframeSupport: true },
            softness: { id: 'softness', matchNames: ['ADBE Drop Shadow-0005'], aliases: ['Softness'], type: 'scalar', min: 0, max: 1000, defaultValue: 0, keyframeSupport: true }
          }
        }
      }
    },

    basic3d: {
      id: 'basic3d',
      displayName: 'Basic 3D',
      category: '3d',
      performanceCost: 'moderate',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Basic 3D'],
          displayNames: ['Basic 3D'],
          insertionStrategy: 'Discover via QE; resolve Swivel / Tilt / Distance to Image',
          verificationStrategy: 'Verify Swivel & Tilt property values and keyframes',
          rollbackStrategy: 'Restore snapshot or remove effect',
          properties: {
            swivel: { id: 'swivel', matchNames: ['AE.ADBE Basic 3D-0001'], aliases: ['Swivel'], type: 'angle', min: -32768, max: 32768, defaultValue: 0, keyframeSupport: true },
            tilt: { id: 'tilt', matchNames: ['AE.ADBE Basic 3D-0002'], aliases: ['Tilt'], type: 'angle', min: -32768, max: 32768, defaultValue: 0, keyframeSupport: true },
            distanceToImage: { id: 'distanceToImage', matchNames: ['AE.ADBE Basic 3D-0003'], aliases: ['Distance to Image'], type: 'scalar', min: -1000, max: 1000, defaultValue: 0, keyframeSupport: true }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Basic 3D'],
          displayNames: ['Basic 3D'],
          insertionStrategy: 'ADBE Effect Parade -> addProperty("ADBE Basic 3D") (or native layer.threeDLayer = true for real 3D)',
          verificationStrategy: 'Read back Swivel / Tilt / 3D Orientation keyframes',
          rollbackStrategy: 'Remove effect property on failure',
          properties: {
            swivel: { id: 'swivel', matchNames: ['ADBE Basic 3D-0001'], aliases: ['Swivel'], type: 'angle', min: -32768, max: 32768, defaultValue: 0, keyframeSupport: true },
            tilt: { id: 'tilt', matchNames: ['ADBE Basic 3D-0002'], aliases: ['Tilt'], type: 'angle', min: -32768, max: 32768, defaultValue: 0, keyframeSupport: true },
            distanceToImage: { id: 'distanceToImage', matchNames: ['ADBE Basic 3D-0003'], aliases: ['Distance to Image'], type: 'scalar', min: -1000, max: 1000, defaultValue: 0, keyframeSupport: true }
          }
        }
      }
    },

    turbulentDisplace: {
      id: 'turbulentDisplace',
      displayName: 'Turbulent Displace',
      category: 'distortion',
      performanceCost: 'heavy',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Turbulent Displace'],
          displayNames: ['Turbulent Displace'],
          insertionStrategy: 'Discover via QE; heavy GPU/CPU cost in PPRO 23.6',
          verificationStrategy: 'Verify Amount / Size / Evolution keyframes',
          rollbackStrategy: 'Restore snapshot or remove effect',
          properties: {
            amount: { id: 'amount', matchNames: ['AE.ADBE Turbulent Displace-0002'], aliases: ['Amount'], type: 'scalar', min: 0, max: 1000, defaultValue: 50, keyframeSupport: true },
            size: { id: 'size', matchNames: ['AE.ADBE Turbulent Displace-0003'], aliases: ['Size'], type: 'scalar', min: 2, max: 1000, defaultValue: 100, keyframeSupport: true },
            evolution: { id: 'evolution', matchNames: ['AE.ADBE Turbulent Displace-0006'], aliases: ['Evolution'], type: 'angle', min: -32768, max: 32768, defaultValue: 0, keyframeSupport: true }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Turbulent Displace'],
          displayNames: ['Turbulent Displace'],
          insertionStrategy: 'ADBE Effect Parade -> addProperty("ADBE Turbulent Displace")',
          verificationStrategy: 'Read back Amount / Size / Evolution',
          rollbackStrategy: 'Remove effect property on failure',
          properties: {
            amount: { id: 'amount', matchNames: ['ADBE Turbulent Displace-0002'], aliases: ['Amount'], type: 'scalar', min: 0, max: 1000, defaultValue: 50, keyframeSupport: true },
            size: { id: 'size', matchNames: ['ADBE Turbulent Displace-0003'], aliases: ['Size'], type: 'scalar', min: 2, max: 1000, defaultValue: 100, keyframeSupport: true },
            evolution: { id: 'evolution', matchNames: ['ADBE Turbulent Displace-0006'], aliases: ['Evolution'], type: 'angle', min: -32768, max: 32768, defaultValue: 0, keyframeSupport: true }
          }
        }
      }
    },

    lumetriColor: {
      id: 'lumetriColor',
      displayName: 'Lumetri Color',
      category: 'color',
      performanceCost: 'heavy',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Lumetri'],
          displayNames: ['Lumetri Color'],
          insertionStrategy: 'Discover via QE; heavy color pipeline effect',
          verificationStrategy: 'Verify Basic Correction Temperature/Tint/Exposure properties when accessible',
          rollbackStrategy: 'Restore snapshot or remove effect',
          properties: {
            temperature: { id: 'temperature', matchNames: ['AE.ADBE Lumetri-0008'], aliases: ['Temperature'], type: 'scalar', min: -100, max: 100, defaultValue: 0, keyframeSupport: true },
            tint: { id: 'tint', matchNames: ['AE.ADBE Lumetri-0009'], aliases: ['Tint'], type: 'scalar', min: -100, max: 100, defaultValue: 0, keyframeSupport: true },
            exposure: { id: 'exposure', matchNames: ['AE.ADBE Lumetri-0011'], aliases: ['Exposure'], type: 'scalar', min: -4, max: 4, defaultValue: 0, keyframeSupport: true }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Lumetri'],
          displayNames: ['Lumetri Color'],
          insertionStrategy: 'ADBE Effect Parade -> addProperty("ADBE Lumetri")',
          verificationStrategy: 'Read back Temperature / Tint / Exposure',
          rollbackStrategy: 'Remove effect property on failure',
          properties: {
            temperature: { id: 'temperature', matchNames: ['ADBE Lumetri-0008'], aliases: ['Temperature'], type: 'scalar', min: -100, max: 100, defaultValue: 0, keyframeSupport: true },
            tint: { id: 'tint', matchNames: ['ADBE Lumetri-0009'], aliases: ['Tint'], type: 'scalar', min: -100, max: 100, defaultValue: 0, keyframeSupport: true },
            exposure: { id: 'exposure', matchNames: ['ADBE Lumetri-0011'], aliases: ['Exposure'], type: 'scalar', min: -4, max: 4, defaultValue: 0, keyframeSupport: true }
          }
        }
      }
    },

    tint: {
      id: 'tint',
      displayName: 'Tint',
      category: 'color',
      performanceCost: 'lightweight',
      hosts: {
        PPRO: {
          supported: true,
          requiresQEInsertion: true,
          matchNames: ['AE.ADBE Tint'],
          displayNames: ['Tint'],
          insertionStrategy: 'Text-local white/luminance color approximation (Map White To = startColor, Amount to Tint = 100% -> 0% to reveal resting text color)',
          verificationStrategy: 'Verify Map White To color / Amount to Tint keyframe readback; mark explicitly as approximation if endColor != resting text fill',
          rollbackStrategy: 'Reset Amount to Tint / remove effect where supported',
          properties: {
            mapBlackTo: { id: 'mapBlackTo', matchNames: ['AE.ADBE Tint-0001'], aliases: ['Map Black To'], type: 'color', defaultValue: '#000000', keyframeSupport: true },
            mapWhiteTo: { id: 'mapWhiteTo', matchNames: ['AE.ADBE Tint-0002'], aliases: ['Map White To'], type: 'color', defaultValue: '#FFFFFF', keyframeSupport: true },
            amountToTint: { id: 'amountToTint', matchNames: ['AE.ADBE Tint-0003'], aliases: ['Amount to Tint'], type: 'scalar', min: 0, max: 100, defaultValue: 100, keyframeSupport: true }
          }
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Tint'],
          displayNames: ['Tint'],
          insertionStrategy: 'Available via ADBE Effect Parade, though AEFT prefers native ADBE Text Fill Color Animator for true arbitrary text color transitions',
          verificationStrategy: 'Read back Amount to Tint / Map White To',
          rollbackStrategy: 'Remove effect property on failure',
          properties: {
            mapBlackTo: { id: 'mapBlackTo', matchNames: ['ADBE Tint-0001'], aliases: ['Map Black To'], type: 'color', defaultValue: '#000000', keyframeSupport: true },
            mapWhiteTo: { id: 'mapWhiteTo', matchNames: ['ADBE Tint-0002'], aliases: ['Map White To'], type: 'color', defaultValue: '#FFFFFF', keyframeSupport: true },
            amountToTint: { id: 'amountToTint', matchNames: ['ADBE Tint-0003'], aliases: ['Amount to Tint'], type: 'scalar', min: 0, max: 100, defaultValue: 100, keyframeSupport: true }
          }
        }
      }
    },

    nativeMask: {
      id: 'nativeMask',
      displayName: 'Native Mask',
      category: 'mask',
      performanceCost: 'lightweight',
      hosts: {
        PPRO: {
          supported: false,
          programmaticShapeUnsupported: true,
          matchNames: ['AE.ADBE AEMask'],
          displayNames: ['Mask', 'Opacity Mask'],
          insertionStrategy: 'Programmatic Bezier Mask Path creation is NOT exposed on PPRO ExtendScript DOM; use Crop / Linear Wipe after Transform instead',
          verificationStrategy: 'Verify Crop or Linear Wipe keys instead',
          rollbackStrategy: 'N/A',
          properties: {}
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Mask Atom'],
          displayNames: ['Mask'],
          insertionStrategy: 'layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); animate ADBE Mask Shape relative to sourceRectAtTime()',
          verificationStrategy: 'Verify ADBE Mask Atom existence, Shape keyframes/vertices inside text bounds, and ADBE Mask Feather',
          rollbackStrategy: 'Remove newly added ADBE Mask Atom from ADBE Mask Parade',
          properties: {
            maskShape: { id: 'maskShape', matchNames: ['ADBE Mask Shape'], aliases: ['Mask Path'], type: 'shape', defaultValue: null, keyframeSupport: true },
            maskFeather: { id: 'maskFeather', matchNames: ['ADBE Mask Feather'], aliases: ['Mask Feather'], type: 'point2d', min: [0, 0], max: [1000, 1000], defaultValue: [0, 0], keyframeSupport: true },
            maskOpacity: { id: 'maskOpacity', matchNames: ['ADBE Mask Opacity'], aliases: ['Mask Opacity'], type: 'scalar', min: 0, max: 100, defaultValue: 100, keyframeSupport: true },
            maskExpansion: { id: 'maskExpansion', matchNames: ['ADBE Mask Expansion'], aliases: ['Mask Expansion'], type: 'scalar', min: -1000, max: 1000, defaultValue: 0, keyframeSupport: true }
          }
        }
      }
    },

    textAnimator: {
      id: 'textAnimator',
      displayName: 'Native Text Fill & Animator',
      category: 'text',
      performanceCost: 'lightweight',
      hosts: {
        PPRO: {
          supported: false,
          matchNames: ['AE.PR Text'],
          displayNames: ['Text'],
          insertionStrategy: 'PPRO Source Text color & per-character animator props are packed in binary Source Text and NOT keyframeable via ComponentParam',
          verificationStrategy: 'Report missing native fill animation honestly and offer verified blur+pos+opacity (+ optional Tint approximation)',
          rollbackStrategy: 'N/A',
          properties: {}
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Text Animator', 'ADBE Text Animators'],
          displayNames: ['Text Animator'],
          insertionStrategy: 'TextLayer -> ADBE Text Properties -> ADBE Text Animators -> addProperty("ADBE Text Animator") -> add ADBE Text Fill Color / ADBE Text Position 3D / ADBE Text Opacity / ADBE Text Blur',
          verificationStrategy: 'Confirm Animator property values and keyframe counts ([R,G,B,1] normalized 0..1 for Fill Color)',
          rollbackStrategy: 'Remove newly added Text Animator from ADBE Text Animators on failure',
          properties: {
            fillColor: { id: 'fillColor', matchNames: ['ADBE Text Fill Color'], aliases: ['Fill Color'], type: 'color', defaultValue: '#FFFFFF', keyframeSupport: true },
            position3d: { id: 'position3d', matchNames: ['ADBE Text Position 3D'], aliases: ['Position'], type: 'point2d', defaultValue: [0, 0], keyframeSupport: true },
            opacity: { id: 'opacity', matchNames: ['ADBE Text Opacity'], aliases: ['Opacity'], type: 'scalar', min: 0, max: 100, defaultValue: 100, keyframeSupport: true },
            blur: { id: 'blur', matchNames: ['ADBE Text Blur'], aliases: ['Blur'], type: 'point2d', min: [0, 0], max: [1000, 1000], defaultValue: [0, 0], keyframeSupport: true },
            trackingAmount: { id: 'trackingAmount', matchNames: ['ADBE Text Tracking Amount'], aliases: ['Tracking Amount'], type: 'scalar', min: -1000, max: 1000, defaultValue: 0, keyframeSupport: true }
          }
        }
      }
    },

    glow: {
      id: 'glow',
      displayName: 'Glow',
      category: 'glow',
      performanceCost: 'moderate',
      hosts: {
        PPRO: {
          supported: false,
          matchNames: ['AE.ADBE Glo2'],
          displayNames: ['Glow'],
          insertionStrategy: 'Premiere Pro does not bundle After Effects ADBE Glo2 natively; use Drop Shadow / Alpha Glow approximation or Sapphire S_Glow / Continuum BCC Glow.',
          verificationStrategy: 'Fallback via Drop Shadow (AE.ADBE Drop Shadow) or Alpha Glow',
          rollbackStrategy: 'N/A',
          properties: {}
        },
        AEFT: {
          supported: true,
          requiresQEInsertion: false,
          matchNames: ['ADBE Glo2', 'ADBE Glow'],
          displayNames: ['Glow'],
          insertionStrategy: 'layer.property("ADBE Effect Parade").addProperty("ADBE Glo2")',
          verificationStrategy: 'Verify ADBE Glo2-0002 (Glow Radius) and ADBE Glo2-0003 (Glow Intensity) keyframes',
          rollbackStrategy: 'Remove newly inserted ADBE Glo2 effect property',
          properties: {
            threshold: { id: 'threshold', matchNames: ['ADBE Glo2-0001'], aliases: ['Glow Threshold'], type: 'scalar', min: 0, max: 100, defaultValue: 60, keyframeSupport: true },
            radius: { id: 'radius', matchNames: ['ADBE Glo2-0002'], aliases: ['Glow Radius'], type: 'scalar', min: 0, max: 1000, defaultValue: 10, keyframeSupport: true },
            intensity: { id: 'intensity', matchNames: ['ADBE Glo2-0003'], aliases: ['Glow Intensity'], type: 'scalar', min: 0, max: 10, defaultValue: 1, keyframeSupport: true }
          }
        }
      }
    }
  };

  var runtimeDiscovery = {
    PPRO: { probedAt: null, effects: {}, rawVideoEffectsCount: 0 },
    AEFT: { probedAt: null, effects: {}, checkedCount: 0 }
  };

  function getAll() {
    var out = [], k;
    for (k in EFFECT_DEFINITIONS) {
      if (Object.prototype.hasOwnProperty.call(EFFECT_DEFINITIONS, k)) {
        out.push(EFFECT_DEFINITIONS[k]);
      }
    }
    return out;
  }

  function getById(id) {
    return EFFECT_DEFINITIONS[id] || null;
  }

  function getForHost(hostId) {
    var list = getAll(), out = [];
    for (var i = 0; i < list.length; i++) {
      var def = list[i];
      if (def.hosts && def.hosts[hostId]) {
        out.push({
          id: def.id,
          displayName: def.displayName,
          category: def.category,
          performanceCost: def.performanceCost,
          hostSpec: def.hosts[hostId],
          runtime: runtimeDiscovery[hostId] ? runtimeDiscovery[hostId].effects[def.id] || null : null
        });
      }
    }
    return out;
  }

  function validatePropertyWrite(effectId, propId, value, hostId) {
    hostId = hostId || 'PPRO';
    var def = getById(effectId);
    if (!def || !def.hosts || !def.hosts[hostId]) {
      return { valid: false, reason: 'Unknown effect "' + effectId + '" for host ' + hostId };
    }
    var prop = def.hosts[hostId].properties ? def.hosts[hostId].properties[propId] : null;
    if (!prop) {
      return { valid: false, reason: 'Property "' + propId + '" not defined on ' + effectId + ' (' + hostId + ')' };
    }
    var isArr = Object.prototype.toString.call(value) === '[object Array]';
    if (prop.type === 'point2d') {
      if (!isArr || value.length < 2 || typeof value[0] !== 'number' || typeof value[1] !== 'number') {
        return { valid: false, reason: 'Type mismatch: expected 2D numeric vector [x, y] for ' + propId + ', got scalar/invalid value.' };
      }
      return { valid: true, value: [Number(value[0]), Number(value[1])] };
    }
    if (prop.type === 'color') {
      if (typeof value === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(value)) {
        return { valid: true, value: value.toUpperCase() };
      }
      if (isArr && value.length >= 3) {
        return { valid: true, value: value.slice(0, 4) };
      }
      return { valid: false, reason: 'Type mismatch: expected hex color or RGBA array for ' + propId };
    }
    if (prop.type === 'shape') {
      if (value && typeof value === 'object') return { valid: true, value: value };
      return { valid: false, reason: 'Expected Shape descriptor for ' + propId };
    }
    if (isArr) {
      return { valid: false, reason: 'Type mismatch: cannot write vector array into scalar property ' + propId };
    }
    var num = Number(value);
    if (!isFinite(num)) {
      return { valid: false, reason: 'Non-finite scalar value for ' + propId };
    }
    if (typeof prop.min === 'number' && num < prop.min) num = prop.min;
    if (typeof prop.max === 'number' && num > prop.max) num = prop.max;
    return { valid: true, value: num };
  }

  function recordHostDiscovery(hostId, report) {
    if (!hostId || !report || typeof report !== 'object') return;
    if (!runtimeDiscovery[hostId]) runtimeDiscovery[hostId] = { probedAt: null, effects: {} };
    runtimeDiscovery[hostId].probedAt = new Date().toISOString();
    if (typeof report.rawVideoEffectsCount === 'number') {
      runtimeDiscovery[hostId].rawVideoEffectsCount = report.rawVideoEffectsCount;
    }
    if (typeof report.checkedCount === 'number') {
      runtimeDiscovery[hostId].checkedCount = report.checkedCount;
    }
    if (report.effects && typeof report.effects === 'object') {
      for (var k in report.effects) {
        if (Object.prototype.hasOwnProperty.call(report.effects, k)) {
          runtimeDiscovery[hostId].effects[k] = report.effects[k];
        }
      }
    }
  }

  function getDiscoveryState(hostId) {
    return runtimeDiscovery[hostId] || null;
  }

  function resolveHostEffectAvailability(effectIds, hostId) {
    effectIds = effectIds || [];
    var disc = runtimeDiscovery[hostId] && runtimeDiscovery[hostId].effects ? runtimeDiscovery[hostId].effects : {};
    var missing = [];
    var unverified = [];
    var details = [];

    for (var i = 0; i < effectIds.length; i++) {
      var id = effectIds[i];
      var def = getById(id);
      var hostSpec = def && def.hosts ? def.hosts[hostId] : null;
      var rt = disc[id] || null;
      if (!def || !hostSpec || !hostSpec.supported) {
        missing.push(id);
        details.push({ id: id, available: false, verified: false, reason: hostSpec ? hostSpec.insertionStrategy : 'Not supported on ' + hostId });
      } else if (rt && rt.available === false) {
        missing.push(id);
        details.push({ id: id, available: false, verified: true, reason: rt.reason || 'Not installed in running host' });
      } else if (rt && rt.available === true) {
        details.push({ id: id, available: true, verified: true, resolvedName: rt.resolvedName || def.displayName, matchName: rt.matchName || null });
      } else {
        unverified.push(id);
        details.push({ id: id, available: true, verified: false, resolvedName: def.displayName });
      }
    }

    return {
      allSupported: missing.length === 0,
      allRuntimeVerified: missing.length === 0 && unverified.length === 0,
      missing: missing,
      unverified: unverified,
      details: details
    };
  }

  var api = {
    DEFINITIONS: EFFECT_DEFINITIONS,
    getAll: getAll,
    getById: getById,
    getForHost: getForHost,
    validatePropertyWrite: validatePropertyWrite,
    recordHostDiscovery: recordHostDiscovery,
    getDiscoveryState: getDiscoveryState,
    resolveHostEffectAvailability: resolveHostEffectAvailability
  };

  TM.effectRegistry = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
