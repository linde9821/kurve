/**
 *
 * Program:     Kurve
 * Author:      Markus Mächler, marmaechler@gmail.com
 * License:     http://www.gnu.org/licenses/gpl.txt
 * Link:        http://achtungkurve.com
 *
 * Copyright © 2014, 2015 Markus Mächler
 *
 * Kurve is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Kurve is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Kurve.  If not, see <http://www.gnu.org/licenses/>.
 *
 */

'use strict';

Kurve.Sound = {
    onUserInteractionBound: null,
    muted: true,
    audios: {
        'menu-music': {
            source: 'menu-music.mp3'
        },
        'menu-navigate': {
            source: 'menu-navigate.mp3'
        },
        'menu-error': {
            source: 'menu-error.mp3'
        },
        'game-music-stem-1': {
            source: 'game-music-stem-1.mp3'
        },
        'game-music-stem-2': {
            source: 'game-music-stem-2.mp3'
        },
        'game-music-stem-3': {
            source: 'game-music-stem-3.mp3'
        },
        'game-music-stem-4': {
            source: 'game-music-stem-4.mp3'
        },
        'game-victory': {
            source: 'game-victory.mp3'
        },
        'game-end': {
            source: 'game-end.mp3'
        },
        'game-deathmatch': {
            source: 'game-deathmatch.mp3'
        },
        'game-pause-in': {
            source: 'game-pause-in.mp3'
        },
        'game-pause-out': {
            source: 'game-pause-out.mp3'
        },
        'game-start-in': {
            source: 'game-start-in.mp3'
        },
        'game-start-out': {
            source: 'game-start-out.mp3'
        },
        'game-power-up': {
            source: 'game-power-up.mp3'
        },
        'curve-crashed': {
            source: 'curve-crashed.mp3'
        }
    },
    audioPlayers: [],
    webAudioContext: null,
    webAudioBuffers: {},
    defaultOptions: {
        loop: false,
        background: false,
        fade: 0,
        reset: false,
        resetOnEnded: true,
        volume: 1,
    },

    init: function() {
        if (u.isIE()) {
            return; //Sound not supported
        }

        this.initSuperpowerSounds();
        this.initPlayerSounds();
        this.initWebAudio();
        this.preloadAudio();

        if (Kurve.Storage.has('kurve.sound.muted', 'sessionStorage')) {
            this.muted = Kurve.Storage.get('kurve.sound.muted', 'sessionStorage');
        } else {
            Kurve.Storage.set('kurve.sound.muted', this.muted, 'sessionStorage');
        }

        if (this.muted) {
            this.setButtonText('Sound off');
        } else {
            this.setButtonText('Sound on');
        }
    },

    initSuperpowerSounds: function() {
        for (var i in Kurve.Superpowerconfig.types) {
            if ( !Array.isArray(Kurve.Superpowerconfig[i].audios) ) continue;

            Kurve.Superpowerconfig[i].audios.forEach(function(audio) {
                this.audios[audio['key']] = {
                    source: audio['source']
                }
            }.bind(this));
        }
    },

    initPlayerSounds: function() {
        Kurve.Config.Players.forEach(function(playerConfig) {
            if ( !playerConfig.loseSound ) return;

            this.audios[this.getLoseSoundKey(playerConfig.name)] = {
                source: playerConfig.loseSound
            };
        }.bind(this));
    },

    getLoseSoundKey: function(playerName) {
        return 'player-lose-' + playerName;
    },

    hasAudio: function(soundKey) {
        return this.audios[soundKey] !== undefined;
    },

    preloadAudio: function() {
        for (var i in this.audios) {
            var url = this.getSoundUrl(i);

            if (this.webAudioContext) {
                this.loadWebAudioBuffer(url);
            } else {
                new Audio(url);
            }
        }
    },

    getSoundUrl: function(soundKey) {
        return Kurve.Config.Sound.soundPath + this.audios[soundKey].source;
    },

    // Safari only allows delayed playback of <audio> elements that were started by a user interaction before,
    // and starts them with a noticeable lag. Web Audio has to be unlocked only once.
    initWebAudio: function() {
        var AudioContext = window.AudioContext || window.webkitAudioContext;

        // Sound files can not be requested when the game is opened directly from the file system
        if (!u.isSafari() || !AudioContext || window.location.protocol === 'file:') return;

        var context = this.webAudioContext = new AudioContext();
        var resume = function() {
            // Safari may interrupt the context again later on, so the listeners are never removed
            if (context.state !== 'running') context.resume().catch(function() {});
        };

        ['keydown', 'mousedown', 'click', 'touchend'].forEach(function(eventName) {
            window.addEventListener(eventName, resume, true);
        });
    },

    loadWebAudioBuffer: function(url) {
        if (this.webAudioBuffers[url] === undefined) {
            var context = this.webAudioContext;

            this.webAudioBuffers[url] = fetch(url).then(function(response) {
                if (!response.ok) throw new Error('Could not load sound ' + url);

                return response.arrayBuffer();
            }).then(function(data) {
                return new Promise(function(resolve, reject) {
                    // Older Safari versions only support the callback syntax
                    context.decodeAudioData(data, resolve, reject);
                });
            });

            this.webAudioBuffers[url].catch(function(e) {
                console.warn(e);
            });
        }

        return this.webAudioBuffers[url];
    },

    createAudio: function(soundKey) {
        var url = this.getSoundUrl(soundKey);

        return this.webAudioContext ? new Kurve.WebAudio(this.webAudioContext, this.loadWebAudioBuffer(url)) : new Audio(url);
    },

    registerUserInteractionListener: function(callback) {
        this.onUserInteractionBound = this.onUserInteraction.bind(this, callback);

        window.addEventListener('keydown', this.onUserInteractionBound, false);
        window.document.body.addEventListener('click', this.onUserInteractionBound, false);
    },

    onUserInteraction: function(callback) {
        window.removeEventListener('keydown', this.onUserInteractionBound, false);
        window.document.body.removeEventListener('click', this.onUserInteractionBound, false);

        if ( typeof callback === 'function' ) {
            callback();
        }
    },

    getAudioPlayer: function() {
        if (u.isIE()) {
            // Sound not supported, return stub player
            return this.getStubAudioPlayer();
        }

        var player = new Kurve.AudioPlayer(this.audios);

        player.setMuted(this.muted);
        this.audioPlayers.push(player);

        return player;
    },

    toggleSound: function() {
        if (this.muted === false) {
            this.audioPlayers.forEach(function(player) {
                player.setMuted('all', true);
            });
            this.muted = true;
            this.setButtonText('Sound off');
        } else {
            this.audioPlayers.forEach(function(player) {
                player.setMuted('all', false);
            });
            this.muted = false;
            this.setButtonText('Sound on');
        }

        Kurve.Storage.set('kurve.sound.muted', this.muted, 'sessionStorage');
    },
    
    setButtonText: function (text) {
        var buttonList= document.getElementsByClassName('toggle-sound');

        for (var i = 0; i < buttonList.length; i++) {
            buttonList[i].innerText = text;
        }
    },

    onCreditsCloseClicked: function () {
        Kurve.Lightbox.hide();
    },

    onCreditsClicked: function () {
        Kurve.Lightbox.show(document.getElementById('credits').innerHTML);
    },

    getStubAudioPlayer: function () {
        return {
            play: function(soundKey, options) { },
            pause: function(soundKey, options) { },
            setVolume: function(soundKey, options, callback) { },
            setMuted: function(soundKey, muted) { }
        };
    }
};

Kurve.AudioPlayer = function(audios) {
    this.audios = audios;
    this.activeAudioMap = {};
};

Kurve.AudioPlayer.prototype.play = function(soundKey, options) {
    var audioOptions = u.merge({}, Kurve.Sound.defaultOptions, options);

    if ( soundKey === undefined ) return;
    if ( this.audios[soundKey] === undefined ) return;
    if ( Kurve.Sound.muted && !audioOptions['background'] ) return;

    if ( this.activeAudioMap[soundKey] === undefined ) {
        this.activeAudioMap[soundKey] = Kurve.Sound.createAudio(soundKey);
    }

    var audio = this.activeAudioMap[soundKey];
    var restartBuffer = .25;

    audio.loop = audioOptions.loop;
    audio.muted = Kurve.Sound.muted;
    audio.volume = 0;
    audio.onended = function() {
        if ( audioOptions.resetOnEnded && audio.currentTime !== 0) {
            audio.currentTime = 0;
        }
    };

    if (audio.loop && !audio.hasGaplessLoop) {
        //See https://stackoverflow.com/questions/7330023/gapless-looping-audio-html5
        audio.addEventListener('timeupdate', function() {
            if (this.currentTime > this.duration - restartBuffer) {
                this.currentTime = 0;
                this.play()
            }
        }, false);
    }

    if (audioOptions.reset && audio.currentTime !== 0) {
        audio.currentTime = 0;
    }

    this.setVolume(soundKey, {fade: audioOptions.fade, volume: audioOptions.volume});

    audio.play().catch(function(e) {
        if ( audioOptions.background ) {
            // User interaction required to start sound because of the browser Autoplay Policy
            Kurve.Sound.registerUserInteractionListener(audio.play.bind(audio));
        }
    });
};

Kurve.AudioPlayer.prototype.pause = function(soundKey, options) {
    if ( soundKey !== 'all' && this.activeAudioMap[soundKey] === undefined ) return;

    if ( soundKey === 'all' ) {
        for (var i in this.activeAudioMap) {
            this.pause(i, options);
        }
    } else {
        var audioOptions = u.merge({}, Kurve.Sound.defaultOptions, options);
        var audio = this.activeAudioMap[soundKey];
        var stopAudio = function() {
            audio.pause();

            if (audioOptions.reset && audio.currentTime !== 0) {
                audio.currentTime = 0
            }
        };

        this.setVolume(soundKey, {fade: audioOptions.fade, volume: 0}, stopAudio);
    }
};

Kurve.AudioPlayer.prototype.setVolume = function(soundKey, options, callback) {
    if ( options.volume === undefined ) return;
    if ( this.activeAudioMap[soundKey] === undefined ) return;

    var audio = this.activeAudioMap[soundKey];

    if (options.fade === undefined || options.fade === 0 ) {
        audio.volume = options.volume;
        if ( typeof callback === 'function' ) callback();
    } else {
        if ( typeof audio.fadeTimeOut !== 'undefined' ) clearTimeout(audio.fadeTimeOut);

        var fadeStep = 1 / (options.fade / Kurve.Config.Sound.fadeTimeOut);
        var fadeIn = audio.volume < options.volume;
        var fadeTimeOutFunction = function () {
            audio.volume = fadeIn ? Math.min(1, audio.volume + fadeStep) : Math.max(0, audio.volume - fadeStep);

            if (fadeIn && audio.volume < options.volume || !fadeIn && audio.volume > options.volume) {
                //still fading
                audio.fadeTimeOut = setTimeout(fadeTimeOutFunction, Kurve.Config.Sound.fadeTimeOut);
            } else {
                //finished fading
                if ( typeof callback === 'function' ) callback();
            }
        }.bind(this);

        audio.fadeTimeOut = setTimeout(fadeTimeOutFunction, Kurve.Config.Sound.fadeTimeOut);
    }
};

Kurve.AudioPlayer.prototype.setMuted = function(soundKey, muted) {
    if ( soundKey === undefined || muted === undefined ) return;

    if ( soundKey === 'all' ) {
        for (var i in this.activeAudioMap) {
            this.activeAudioMap[i].muted = muted;
        }
    } else if ( this.activeAudioMap[soundKey] !== undefined ) {
        this.activeAudioMap[soundKey].muted = muted;
    }
};

/**
 * Implements the subset of the HTMLAudioElement interface used by Kurve.AudioPlayer based on the Web Audio API.
 */
Kurve.WebAudio = function(context, bufferPromise) {
    this.context = context;
    this.bufferPromise = bufferPromise;
    this.gainNode = context.createGain();
    this.gainNode.connect(context.destination);

    this.hasGaplessLoop = true;
    this.loop = false;
    this.onended = null;

    this._buffer = null;
    this._source = null;
    this._playing = false;
    this._offset = 0;
    this._startTime = 0;
    this._volume = 1;
    this._muted = false;
};

Object.defineProperties(Kurve.WebAudio.prototype, {
    volume: {
        get: function() { return this._volume; },
        set: function(volume) {
            this._volume = volume;
            this._updateGain();
        }
    },
    muted: {
        get: function() { return this._muted; },
        set: function(muted) {
            this._muted = muted;
            this._updateGain();
        }
    },
    currentTime: {
        get: function() {
            if (!this._source) return this._offset;

            var time = this._offset + this.context.currentTime - this._startTime;

            return this.loop ? time % this._buffer.duration : Math.min(time, this._buffer.duration);
        },
        set: function(time) {
            var wasStarted = this._source !== null;

            this._stopSource();
            this._offset = time;

            if (wasStarted) this._startSource();
        }
    }
});

Kurve.WebAudio.prototype.play = function() {
    if (this._playing) return Promise.resolve();

    this._playing = true;

    return this.bufferPromise.then(function(buffer) {
        this._buffer = buffer;

        // Might have been paused or already started while the sound was loading
        if (this._playing && !this._source) this._startSource();
    }.bind(this));
};

Kurve.WebAudio.prototype.pause = function() {
    var time = this.currentTime;

    this._playing = false;
    this._stopSource();
    this._offset = time;
};

Kurve.WebAudio.prototype._startSource = function() {
    var source = this.context.createBufferSource();

    source.buffer = this._buffer;
    source.loop = this.loop;
    source.connect(this.gainNode);
    source.onended = function() {
        if (this._source !== source) return;

        this._stopSource();
        this._playing = false;
        this._offset = 0; // like <audio>, an ended sound is played from the start again

        if (typeof this.onended === 'function') this.onended();
    }.bind(this);

    this._source = source;
    this._startTime = this.context.currentTime;
    source.start(0, this._offset);
};

Kurve.WebAudio.prototype._stopSource = function() {
    if (!this._source) return;

    this._source.onended = null;
    this._source.stop();
    this._source.disconnect();
    this._source = null;
};

Kurve.WebAudio.prototype._updateGain = function() {
    this.gainNode.gain.value = this._muted ? 0 : this._volume;
};
