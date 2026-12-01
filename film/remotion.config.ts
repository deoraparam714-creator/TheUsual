import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setConcurrency(4);
// Rec. 709 colour, so brand colours survive the H.264 encode.
Config.setColorSpace('bt709');
