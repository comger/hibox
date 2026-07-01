// 视频 AI Tool
import { getVideoScene, setVideoScene } from '../utils/status';

const SCENE_SNAPSHOT_MAP = {
  normal: '/scenarios/normal.svg',
  rainstorm: '/scenarios/rainstorm.svg',
  night: '/scenarios/night.svg',
  debris: '/scenarios/debris.svg',
};

export const videoTool = {
  getSnapshot: {
    name: 'get_video_snapshot',
    description: '获取最新视频截图 + AI 识别结果',
    execute: async (input: { station_id: string }) => {
      const scene = getVideoScene();
      return {
        ok: true,
        data: {
          snapshot_url: SCENE_SNAPSHOT_MAP[scene.scene],
          scene: scene.scene,
          confidence: scene.confidence,
          water_level_reading: scene.confidence > 0.75 ? 5.82 : null,
          ai_note: scene.note,
        },
      };
    },
  },

  triggerScene: {
    name: 'trigger_video_scene',
    description: '演示用：切换视频场景',
    execute: async (input: { scene: 'normal' | 'rainstorm' | 'night' | 'debris' }) => {
      setVideoScene(input.scene);
      return {
        ok: true,
        data: { current_scene: input.scene },
      };
    },
  },
};