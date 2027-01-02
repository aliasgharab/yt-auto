import {Composition, Folder} from 'remotion';
import {ToonPurifierfree, ToonPurifierfree_DURATION} from './toons/purifierfree/Short';
import {ToonPhreak, PHREAK_DURATION} from './toons/phreak/Phreak';
import {ToonCuckooegg, ToonCuckooegg_DURATION} from './toons/cuckooegg/Short';
import {ToonStuxnet, ToonStuxnet_DURATION} from './toons/stuxnet/Short';
import {ToonPantherdrive, ToonPantherdrive_DURATION} from './toons/pantherdrive/Short';
import {ToonLorenztwice, ToonLorenztwice_DURATION} from './toons/lorenztwice/Short';
import {ToonFakepage, ToonFakepage_DURATION} from './toons/fakepage/Short';
import {ToonDebugdoor, ToonDebugdoor_DURATION} from './toons/debugdoor/Short';
import {ToonHotziphone, ToonHotziphone_DURATION} from './toons/hotziphone/Short';
import {ToonCillies, ToonCillies_DURATION} from './toons/cillies/Short';
import {ToonOldradar, ToonOldradar_DURATION} from './toons/oldradar/Short';
import {ToonDarkradar, ToonDarkradar_DURATION} from './toons/darkradar/Short';
import {ToonPassfolder, ToonPassfolder_DURATION} from './toons/passfolder/Short';
import {ToonVenonapile, ToonVenonapile_DURATION} from './toons/venonapile/Short';
import {ToonRingingclone, ToonRingingclone_DURATION} from './toons/ringingclone/Short';
import {ToonMove37, ToonMove37_DURATION} from './toons/move37/Short';
import {ToonWormrule, ToonWormrule_DURATION} from './toons/wormrule/Short';
import {ToonEniactubes, ToonEniactubes_DURATION} from './toons/eniactubes/Short';
import {ToonEnigmarule, ToonEnigmarule_DURATION} from './toons/enigmarule/Short';
import {ToonWhammyloop, ToonWhammyloop_DURATION} from './toons/whammyloop/Short';
import {ToonFaxstudio, ToonFaxstudio_DURATION} from './toons/faxstudio/Short';
import {ToonRolldown, ToonRolldown_DURATION} from './toons/rolldown/Short';
import {ToonLawrobot, ToonLawrobot_DURATION} from './toons/lawrobot/Short';
import {ToonResumedice, ToonResumedice_DURATION} from './toons/resumedice/Short';
import {ToonTriangulation, ToonTriangulation_DURATION} from './toons/triangulation/Short';
import {ToonLonelynums, ToonLonelynums_DURATION} from './toons/lonelynums/Short';
import {ThumbCompose, thumbMetadata, THUMB_DEFAULTS} from './thumbs/ThumbCompose';
import {PoseTest, PoseTest2} from './films/pose-test/PoseTest';
import {Boot, BOOT_DURATION} from './films/boot/Boot';
import {StyleTest, TEST_DURATION} from './films/style-test/StyleTest';
import {Enigma, ENIGMA_DURATION} from './films/enigma/Enigma';
import {Thumbnail} from './films/brand/Brand';
import {ToonAvatar, ToonBanner} from './toons/brand/Brand';
import {Compilation, compMetadata, ShortCut, shortMetadata} from './films/cuts/Cuts';
import {FilmMoth, MOTH_DURATION} from './films/moth/Moth';
import {FilmTaumsauk, TAUMSAUK_DURATION} from './films/taumsauk/Taumsauk';
import {FilmApollo1202, APOLLO1202_DURATION} from './films/apollo1202/Apollo1202';
import {FilmCarbanak, CARBANAK_DURATION} from './films/carbanak/Carbanak';
import {FilmCrackas, CRACKAS_DURATION} from './films/crackas/Crackas';
import {FilmShadowbrokers, SHADOWBROKERS_DURATION} from './films/shadowbrokers/Shadowbrokers';
import {FilmWannacry, WANNACRY_DURATION} from './films/wannacry/Wannacry';
import {FilmBnbbridge, BNBBRIDGE_DURATION} from './films/bnbbridge/Bnbbridge';
import {FilmTanstack, TANSTACK_DURATION} from './films/tanstack/Tanstack';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="Boot" component={Boot} durationInFrames={BOOT_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="Enigma" component={Enigma} durationInFrames={ENIGMA_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="Pose-test" component={PoseTest} durationInFrames={60} fps={30} width={1920} height={1080} />
      <Composition id="Pose-test-2" component={PoseTest2} durationInFrames={60} fps={30} width={1920} height={1080} />
      <Folder name="Brand">
        <Composition id="Thumbnail" component={Thumbnail} durationInFrames={31} fps={30} width={1280} height={720} defaultProps={{word: 'Enigma', line: 'The tiny flaw', brow: 0.6}} />
        <Composition id="Avatar" component={ToonAvatar} defaultProps={{expr: 'sly', who: 'host', look: 0, arms: 'hip'}} durationInFrames={31} fps={30} width={800} height={800} />
        <Composition id="Banner" component={ToonBanner} durationInFrames={31} fps={30} width={2560} height={1440} />
      </Folder>
      <Folder name="Cuts">
        <Composition id="ShortCut" component={ShortCut} calculateMetadata={shortMetadata} durationInFrames={1} fps={30} width={1080} height={1920}
          defaultProps={{src: 'cuts/enigma.mp4', from: 0, to: 1053, hook: 'The machine Germany thought was unbreakable', lines: []}} />
        <Composition id="Compilation" component={Compilation} calculateMetadata={compMetadata} durationInFrames={1} fps={30} width={1920} height={1080}
          defaultProps={{title: 'Tech stories', introVoice: null, introFrames: 150, introLines: [], segments: [{src: 'cuts/enigma.mp4', label: 'Enigma', frames: 4524}], card: {word: 'BROKEN.', line: 'Every system has a flaw.', accent: 'Go looking for it.'}}} />
      </Folder>
      <Composition id="FilmMoth" component={FilmMoth} durationInFrames={MOTH_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="FilmTaumsauk" component={FilmTaumsauk} durationInFrames={TAUMSAUK_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="FilmApollo1202" component={FilmApollo1202} durationInFrames={APOLLO1202_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="FilmCarbanak" component={FilmCarbanak} durationInFrames={CARBANAK_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="FilmCrackas" component={FilmCrackas} durationInFrames={CRACKAS_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="FilmShadowbrokers" component={FilmShadowbrokers} durationInFrames={SHADOWBROKERS_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="FilmWannacry" component={FilmWannacry} durationInFrames={WANNACRY_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="FilmBnbbridge" component={FilmBnbbridge} durationInFrames={BNBBRIDGE_DURATION} fps={30} width={1920} height={1080} />
      <Composition id="FilmTanstack" component={FilmTanstack} durationInFrames={TANSTACK_DURATION} fps={30} width={1920} height={1080} />
      {/* FILMS (yt-auto's film builder adds new <Composition> lines above this marker) */}
      <Folder name="Thumbs">
        <Composition id="ThumbCompose" component={ThumbCompose} calculateMetadata={thumbMetadata} defaultProps={THUMB_DEFAULTS}
          durationInFrames={1} fps={30} width={1080} height={1920} />
      </Folder>
      <Folder name="Toons">
        <Composition id="ToonPhreak" component={ToonPhreak} defaultProps={{thumb: false}} durationInFrames={PHREAK_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonRolldown" component={ToonRolldown} defaultProps={{thumb: false}} durationInFrames={ToonRolldown_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonTriangulation" component={ToonTriangulation} defaultProps={{thumb: false}} durationInFrames={ToonTriangulation_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonLawrobot" component={ToonLawrobot} defaultProps={{thumb: false}} durationInFrames={ToonLawrobot_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonResumedice" component={ToonResumedice} defaultProps={{thumb: false}} durationInFrames={ToonResumedice_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonPurifierfree" component={ToonPurifierfree} defaultProps={{thumb: false}} durationInFrames={ToonPurifierfree_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonWhammyloop" component={ToonWhammyloop} defaultProps={{thumb: false}} durationInFrames={ToonWhammyloop_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonFaxstudio" component={ToonFaxstudio} defaultProps={{thumb: false}} durationInFrames={ToonFaxstudio_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonEnigmarule" component={ToonEnigmarule} defaultProps={{thumb: false}} durationInFrames={ToonEnigmarule_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonEniactubes" component={ToonEniactubes} defaultProps={{thumb: false}} durationInFrames={ToonEniactubes_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonWormrule" component={ToonWormrule} defaultProps={{thumb: false}} durationInFrames={ToonWormrule_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonMove37" component={ToonMove37} defaultProps={{thumb: false}} durationInFrames={ToonMove37_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonRingingclone" component={ToonRingingclone} defaultProps={{thumb: false}} durationInFrames={ToonRingingclone_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonOldradar" component={ToonOldradar} defaultProps={{thumb: false}} durationInFrames={ToonOldradar_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonVenonapile" component={ToonVenonapile} defaultProps={{thumb: false}} durationInFrames={ToonVenonapile_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonLonelynums" component={ToonLonelynums} defaultProps={{thumb: false}} durationInFrames={ToonLonelynums_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonCillies" component={ToonCillies} defaultProps={{thumb: false}} durationInFrames={ToonCillies_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonHotziphone" component={ToonHotziphone} defaultProps={{thumb: false}} durationInFrames={ToonHotziphone_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonDebugdoor" component={ToonDebugdoor} defaultProps={{thumb: false}} durationInFrames={ToonDebugdoor_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonFakepage" component={ToonFakepage} defaultProps={{thumb: false}} durationInFrames={ToonFakepage_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonDarkradar" component={ToonDarkradar} defaultProps={{thumb: false}} durationInFrames={ToonDarkradar_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonPassfolder" component={ToonPassfolder} defaultProps={{thumb: false}} durationInFrames={ToonPassfolder_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonLorenztwice" component={ToonLorenztwice} defaultProps={{thumb: false}} durationInFrames={ToonLorenztwice_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonStuxnet" component={ToonStuxnet} defaultProps={{thumb: false}} durationInFrames={ToonStuxnet_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonPantherdrive" component={ToonPantherdrive} defaultProps={{thumb: false}} durationInFrames={ToonPantherdrive_DURATION} fps={30} width={1080} height={1920} />
        <Composition id="ToonCuckooegg" component={ToonCuckooegg} defaultProps={{thumb: false}} durationInFrames={ToonCuckooegg_DURATION} fps={30} width={1080} height={1920} />
        {/* TOONS (yt-auto's toon builder adds new <Composition> lines above this marker) */}
      </Folder>
      <Folder name="Style-tests">
        <Composition id="Style-Pixel" component={StyleTest} durationInFrames={TEST_DURATION} fps={30} width={1920} height={1080} defaultProps={{look: 'pixel' as const}} />
        <Composition id="Style-Neon" component={StyleTest} durationInFrames={TEST_DURATION} fps={30} width={1920} height={1080} defaultProps={{look: 'neon' as const}} />
        <Composition id="Style-Blueprint" component={StyleTest} durationInFrames={TEST_DURATION} fps={30} width={1920} height={1080} defaultProps={{look: 'blueprint' as const}} />
        <Composition id="Style-Chalk" component={StyleTest} durationInFrames={TEST_DURATION} fps={30} width={1920} height={1080} defaultProps={{look: 'chalk' as const}} />
        <Composition id="Style-Documentary" component={StyleTest} durationInFrames={TEST_DURATION} fps={30} width={1920} height={1080} defaultProps={{look: 'documentary' as const}} />
        <Composition id="Style-Comic" component={StyleTest} durationInFrames={TEST_DURATION} fps={30} width={1920} height={1080} defaultProps={{look: 'comic' as const}} />
      </Folder>
    </>
  );
};
