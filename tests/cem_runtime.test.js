import { describe, it, assert, assertEqual } from './framework.js';
import { FreshAnimationsRuntime } from '../src/render/cem_runtime.js';

describe('Fresh Animations CEM runtime', () => {
  const miniBundle = {
    jpms: {
      cow_animations: [
        {
          'var.r': 'random(id)*pi*4',
          'var.step': 'var.step + frame_time * 20',
          'body.rx': 'sin(limb_swing) * 0.2 * limb_speed',
          'head2.rx': 'torad(head_pitch) * 0.5',
          'head2.ry': 'torad(head_yaw) * 0.5',
          'leg1.rx': 'cos(limb_swing) * 0.7 * limb_speed',
          'leg2.rx': '-cos(limb_swing) * 0.7 * limb_speed',
          'leg3.rx': '-cos(limb_swing) * 0.7 * limb_speed',
          'leg4.rx': 'cos(limb_swing) * 0.7 * limb_speed',
          'r_pupil.tx': '0.5',
        },
      ],
    },
    mobs: {
      cow: {
        parts: ['body', 'head2', 'leg1', 'leg2', 'leg3', 'leg4', 'r_pupil'],
        basePose: { body: { ty: -14 } },
        inline: [{ 'varb.baby_model': 'false' }],
        jpms: ['cow_animations'],
      },
      cow_baby: {
        parts: ['body', 'head2', 'leg1', 'leg2', 'leg3', 'leg4'],
        basePose: { body: { ty: -8 } },
        inline: [{ 'varb.baby_model': 'true' }],
        jpms: ['cow_animations'],
      },
    },
  };

  it('evaluates CEM expressions and maps submodels onto existing vanilla model bones', () => {
    const runtime = FreshAnimationsRuntime.fromBundle(miniBundle);
    assertEqual(runtime.has('cow'), true);
    assertEqual(runtime.has('cow', true), true);
    assertEqual(runtime.has('unknown_species'), false);

    const vanillaCowModel = {
      layers: {
        main: {
          root: {
            children: {
              body: {}, head: {},
              right_hind_leg: {}, left_hind_leg: {},
              right_front_leg: {}, left_front_leg: {},
            },
          },
        },
      },
    };
    const mob = { id: 3, x: 0, y: 64, z: 0, health: 10 };
    const pose = runtime.evaluate(mob, 'cow', {
      dt: 1 / 60, limbSwing: 1.0, limbSpeed: 0.8, headYaw: 30, headPitch: -10,
    }, vanillaCowModel);

    assert(pose && pose.head && pose.body, 'head and body should be animated');
    assert(pose.right_hind_leg && pose.left_hind_leg, 'quadruped legs should map onto vanilla bone names');
    assert(Math.abs(pose.right_hind_leg.rotation[0]) > 0.1, 'walking cow leg should swing');
    assertEqual(pose.r_pupil, undefined);
  });

  it('persists var.* state across frames and switches to baby variant when baby:true', () => {
    const runtime = FreshAnimationsRuntime.fromBundle(miniBundle);
    const mob = { id: 5, x: 0, y: 64, z: 0, health: 10 };
    runtime.evaluate(mob, 'cow', { dt: 1 / 20, limbSpeed: 0.5, limbSwing: 0.5 }, null);
    const firstStep = mob._cemRuntime.vars['var.step'];
    runtime.evaluate(mob, 'cow', { dt: 1 / 20, limbSpeed: 0.5, limbSwing: 1.0 }, null);
    assert(mob._cemRuntime.vars['var.step'] > firstStep, 'persistent var.step must advance across frames');

    runtime.evaluate(mob, 'cow', { dt: 1 / 20, baby: true, limbSpeed: 0.5, limbSwing: 1.2 }, null);
    assertEqual(mob._cemRuntime.key, 'cow_baby');
  });
});
