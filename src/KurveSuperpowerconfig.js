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

Kurve.Superpowerconfig = {};

Kurve.Superpowerconfig.types = {
    RUN_FASTER: 'RUN_FASTER',
    RUN_SLOWER: 'RUN_SLOWER',
    JUMP: 'JUMP',
    INVISIBLE: 'INVISIBLE',
    VERTICAL_BAR: 'VERTICAL_BAR',
    CROSS_WALLS: 'CROSS_WALLS',
    DARK_KNIGHT: 'DARK_KNIGHT',
    HYDRA: 'HYDRA',
    REVERSE: 'REVERSE',
    SQUARE_HEAD: 'SQUARE_HEAD',
    CHUCK_NORRIS: 'CHUCK_NORRIS',
    NO_SUPERPOWER: 'NO_SUPERPOWER',
    SHOOT_HOLES: 'SHOOT_HOLES',
    RANDOM: 'RANDOM',
};

/**
 * Strength tiers used by the RANDOM superpower. Every type except RANDOM should be listed exactly once.
 */
Kurve.Superpowerconfig.tiers = {
    STRONG: ['INVISIBLE', 'CROSS_WALLS', 'REVERSE', 'RUN_FASTER', 'JUMP'],
    MEDIUM: ['SHOOT_HOLES', 'VERTICAL_BAR', 'DARK_KNIGHT', 'RUN_SLOWER'],
    WEAK:   ['HYDRA', 'SQUARE_HEAD', 'CHUCK_NORRIS', 'NO_SUPERPOWER'],
};

/**
 * Picks a superpower type for the given curve's player. A tier is drawn first, weighted by the
 * player's standing: trailing players are more likely to get a strong tier, leaders a weak one.
 * Then a type is drawn uniformly from that tier.
 */
Kurve.Superpowerconfig.getRandomType = function(curve) {
    var tiers = Kurve.Superpowerconfig.tiers;
    var points = curve.getGame().curves.map(function(c) { return c.getPlayer().getPoints(); });
    var maxPoints = Math.max.apply(null, points);
    var minPoints = Math.min.apply(null, points);

    // standing: -1 for the leader, 1 for the last player, 0 if everyone is tied
    var standing = 0;
    if ( maxPoints > minPoints ) {
        var midPoints = (maxPoints + minPoints) / 2;
        standing = (midPoints - curve.getPlayer().getPoints()) / ((maxPoints - minPoints) / 2);
    }

    var catchUp = Kurve.Config.Superpower.catchUpStrength * standing;
    var weightedTiers = [
        { types: tiers.STRONG, weight: 1 + catchUp },
        { types: tiers.MEDIUM, weight: 1 },
        { types: tiers.WEAK,   weight: 1 - catchUp },
    ];

    var totalWeight = weightedTiers.reduce(function(sum, tier) { return sum + tier.weight; }, 0);
    var roll = Math.random() * totalWeight;
    var chosenTier = weightedTiers[weightedTiers.length - 1];

    for (var i = 0; i < weightedTiers.length; i++) {
        roll -= weightedTiers[i].weight;
        if ( roll < 0 ) {
            chosenTier = weightedTiers[i];
            break;
        }
    }

    return Kurve.Superpowerconfig.types[chosenTier.types[Math.floor(Math.random() * chosenTier.types.length)]];
};

Kurve.Superpowerconfig.hooks = {
    DRAW_NEXT_FRAME: 'DRAW_NEXT_FRAME',
    DRAW_LINE: 'DRAW_LINE',
    IS_COLLIDED: 'IS_COLLIDED',
    POWER_UP: 'POWER_UP',
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.RUN_FASTER] = {
    label: 'Möhren-Turbo',
    oldLabel: 'run faster',

    hooks: [Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME],

    audios: [
        {
            key: 'superpower-run-faster',
            source: 'superpower/run-faster.mp3'
        }
    ],

    helpers: {
       executionTime: 0,
       initAct: function() {
           this.getAudioPlayer().play('superpower-run-faster', {fade: 500, loop: true, reset: true});
           this.decrementCount();
           this.setIsActive(true);
           this.helpers.executionTime = 4 * Kurve.Game.fps;
       },
       closeAct: function() {
           this.getAudioPlayer().pause('superpower-run-faster', {fade: 500});
           this.setIsActive(false);
       }
    },

    init: function(curve) {

    },

    act: function(hook, curve) {
       if ( !this.isActive() ) this.helpers.initAct.call(this);
       if ( this.helpers.executionTime < 1 ) this.helpers.closeAct.call(this);

       curve.moveToNextFrame();
       curve.checkForCollision();
       curve.drawLine(curve.getField());

       this.helpers.executionTime--;
    },

    close: function(curve) {
        this.setIsActive(false);
    }
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.RUN_SLOWER] = {
    label: 'Mümmel-Modus',
    oldLabel: 'run slower',

    hooks: [Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME],

    audios: [
        {
            key: 'superpower-run-slower',
            source: 'superpower/run-slower.mp3'
        }
    ],

    helpers: {
        initialStepLength: Kurve.Config.Curve.stepLength,
        executionTime: 0,
        initAct: function(curve) {
            this.getAudioPlayer().play('superpower-run-slower', {fade: 500, loop: true, reset: true});
            this.decrementCount();
            this.setIsActive(true);
            this.helpers.executionTime = 6 * Kurve.Game.fps;
            this.helpers.initialStepLength = curve.getOptions().stepLength;

            curve.getOptions().stepLength = this.helpers.initialStepLength / 2;
        },
        closeAct: function(curve) {
            this.getAudioPlayer().pause('superpower-run-slower', {fade: 500});
            this.setIsActive(false);
            curve.getOptions().stepLength = this.helpers.initialStepLength;
        }
    },

    init: function(curve) {

    },

    act: function(hook, curve) {
        if ( !this.isActive() ) this.helpers.initAct.call(this, curve);
        if ( this.helpers.executionTime < 1 ) this.helpers.closeAct.call(this, curve);

        this.helpers.executionTime--;
    },

    close: function(curve) {
        this.setIsActive(false);
        if ( this.helpers.initialStepLength !== null ) curve.getOptions().stepLength = this.helpers.initialStepLength;
    }
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.JUMP] = {
    label: 'Hasensprung',
    oldLabel: 'jump',

    hooks: [Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME],

    audios: [
        {
            key: 'superpower-jump',
            source: 'superpower/jump.mp3'
        }
    ],

    helpers: {
        jumpWidth: 24
    },

    init: function(curve) {

    },

    act: function(hook, curve) {
        if ( !this.isActive() ) {
            var jumpedPositionX = curve.getMovedPositionX(curve.getOptions().stepLength * this.helpers.jumpWidth);
            var jumpedPositionY = curve.getMovedPositionY(curve.getOptions().stepLength * this.helpers.jumpWidth);

            curve.setNextPositionX(jumpedPositionX);
            curve.setNextPositionY(jumpedPositionY);

            this.decrementCount();
            this.setIsActive(true);
            this.getAudioPlayer().play('superpower-jump', {reset: true});
        }

        if ( !curve.getGame().isKeyDown(curve.getPlayer().getKeySuperpower()) ) {
            this.setIsActive(false); //super power key has been released, can be used again
        }
    },

    close: function(curve) {

    }
 };

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.INVISIBLE] = {
    label: 'Ab in den Bau',
    oldLabel: 'invisible',

    hooks: [
        Kurve.Superpowerconfig.hooks.DRAW_LINE,
        Kurve.Superpowerconfig.hooks.IS_COLLIDED
    ],

    audios: [
        {
            key: 'superpower-invisible-start',
            source: 'superpower/invisible-start.mp3'
        },
        {
            key: 'superpower-invisible-end',
            source: 'superpower/invisible-end.mp3'
        }
    ],

    helpers: {
        executionTime: 0,
        initAct: function() {
            this.getAudioPlayer().play('superpower-invisible-start');
            this.decrementCount();
            this.setIsActive(true);
            this.helpers.executionTime = 4 * Kurve.Game.fps; //4s
        },
        closeAct: function() {
            this.getAudioPlayer().play('superpower-invisible-end');
            this.setIsActive(false);
        }
    },

    init: function(curve) {

    },

    act: function(hook, curve) {
        if ( hook === Kurve.Superpowerconfig.hooks.DRAW_LINE ) {
            if ( !this.isActive() ) this.helpers.initAct.call(this);
            if ( this.helpers.executionTime < 1 ) this.helpers.closeAct.call(this);

            curve.setIsInvisible(true);

            this.helpers.executionTime--;
        } else if ( hook === Kurve.Superpowerconfig.hooks.IS_COLLIDED && this.isActive() ) {
            return false;
        }
    },

    close: function(curve) {
        this.setIsActive(false);
    }
 };

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.VERTICAL_BAR] = {
    label: 'Gartenzaun',
    oldLabel: 'vertical bar',

    hooks: [
        Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME
    ],

    audios: [
        {
            key: 'superpower-vertical-bar',
            source: 'superpower/vertical-bar.mp3'
        }
    ],

    helpers: {
        barWidth: 50
    },

    init: function(curve) {

    },

    act: function(hook, curve) {
        if ( !this.isActive() ) {
            var leftEndX = Math.cos(curve.getOptions().angle - Math.PI / 2) * this.helpers.barWidth + curve.getPositionX();
            var leftEndY = Math.sin(curve.getOptions().angle - Math.PI / 2) * this.helpers.barWidth + curve.getPositionY();
            var rightEndX = Math.cos(curve.getOptions().angle + Math.PI / 2) * this.helpers.barWidth + curve.getPositionX();
            var rightEndY = Math.sin(curve.getOptions().angle + Math.PI / 2) * this.helpers.barWidth + curve.getPositionY();

            Kurve.Field.drawLine('curve', leftEndX, leftEndY, rightEndX, rightEndY, curve.getPlayer().getColor(), curve);

            this.getAudioPlayer().play('superpower-vertical-bar', {reset: true});
            this.decrementCount();
            this.setIsActive(true);
        }

        if ( !curve.getGame().isKeyDown(curve.getPlayer().getKeySuperpower()) ) {
            this.setIsActive(false); //super power key has been released, can be used again
        }
    },

    close: function(curve) {

    }
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.CROSS_WALLS] = {
    label: 'Tunnelgräber',
    oldLabel: 'cross walls',

    hooks: [
        Kurve.Superpowerconfig.hooks.IS_COLLIDED
    ],

    audios: [
        {
            key: 'superpower-cross-walls',
            source: 'superpower/cross-walls.mp3'
        }
    ],

    helpers: {
        isCrossingWall: false,
        getWallCrossedPosition: function(curve) {
            var positionX = curve.getNextPositionX();
            var positionY = curve.getNextPositionY();
            var field = curve.getField();
            var posX, posY = 0;

            if ( positionX > field.width ) {
                posX = positionX - field.width;
                posY = positionY;
            } else if ( positionX < 0 ) {
                posX = positionX + field.width;
                posY = positionY;
            } else if ( positionY > field.height ) {
                posX = positionX;
                posY = positionY - field.height;
            } else if (positionY < 0) {
                posX = positionX;
                posY = positionY + field.height;
            } else {
                //point not out of bounds, do not move
                posX = positionX;
                posY = positionY;
            }

            return new Kurve.Point(posX, posY);
        },
        isPointWithSurroundingsOutOfBounds: function(curve, positionX, positionY) {
            var pointSurroundings = Kurve.Field.getPointSurroundings(positionX, positionY);

            for (var pointSurroundingX in pointSurroundings) {
                for (var pointSurroundingY in pointSurroundings[pointSurroundingX]) {
                    if (curve.getField().isPointOutOfBounds(pointSurroundingX, pointSurroundingY)) {
                        return true;
                    }
                 }
            }

            return false;
        }
    },

    init: function(curve) {
        this.setIsActive(true);
    },

    act: function(hook, curve) {
        var nextPositionX = curve.getNextPositionX();
        var nextPositionY = curve.getNextPositionY();
        var isNextPointWithSurroundingsOutOfBounds = this.helpers.isPointWithSurroundingsOutOfBounds(curve, nextPositionX, nextPositionY);

        if ( this.helpers.isCrossingWall ) {
            var isPointWithSurroundingsOutOfBounds = this.helpers.isPointWithSurroundingsOutOfBounds(curve, curve.getPositionX(), curve.getPositionY());

            if ( isPointWithSurroundingsOutOfBounds || isNextPointWithSurroundingsOutOfBounds ) {
                return false; //we are still crossing the wall, do not collide
            } else {
                this.helpers.isCrossingWall = false;
            }
        }

        //isNextPointWithSurroundingsOutOfBounds => collision will be detected, if we have a superpower then deactivate collision detection
        if ( isNextPointWithSurroundingsOutOfBounds && this.getCount() > 0) {
            //if the current position is out of bounds, do make the transition
            if ( Kurve.Field.isPointOutOfBounds(nextPositionX, nextPositionY) ) {
                this.helpers.isCrossingWall = true;
                var movedPosition = this.helpers.getWallCrossedPosition(curve);

                curve.setPosition(movedPosition.getPosX(), movedPosition.getPosY());
                this.decrementCount();
                this.getAudioPlayer().play('superpower-cross-walls', {reset: true});
            }

            return false;
        }

        //use standard collision detection
        return null;
    },

    close: function(curve) {
        this.setIsActive(false);
    }
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.DARK_KNIGHT] = {
    label: 'Licht aus!',
    oldLabel: 'dark knight',

    hooks: [
        Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME
    ],

    audios: [
        {
            key: 'superpower-dark-knight',
            source: 'superpower/dark-knight.mp3'
        }
    ],

    helpers: {
        executionTime: 0,
        darkNightDivId: 'dark-knight',
        initAct: function() {
            if ( !u.hasClass('hidden', this.helpers.darkNightDivId) ) return;

            u.removeClass('hidden', this.helpers.darkNightDivId);
            this.getAudioPlayer().play('superpower-dark-knight');
            this.decrementCount();
            this.setIsActive(true);
            this.helpers.executionTime = 3 * Kurve.Game.fps; //3s
        },
        closeAct: function() {
            u.addClass('hidden', this.helpers.darkNightDivId);
            this.setIsActive(false);
        }
    },

    init: function(curve) {

    },

    act: function(hook, curve) {
        if ( !this.isActive() ) this.helpers.initAct.call(this);
        if ( this.helpers.executionTime < 1 ) this.helpers.closeAct.call(this);

        this.helpers.executionTime--;
    },

    close: function(curve) {
        this.setIsActive(false);

        if ( !u.hasClass('hidden', this.helpers.darkNightDivId) ) u.addClass('hidden', this.helpers.darkNightDivId);
    }
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.HYDRA] = {
    label: 'Karnickel-Klon',
    oldLabel: 'hydra',

    hooks: [
        Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME
    ],

    audios: [
        {
            key: 'superpower-hydra',
            source: 'superpower/hydra.mp3'
        }
    ],

    helpers: {
        angle: 0.1 * Math.PI,
        createCopy: function(curve) {
            var copy = new Kurve.Curve(curve.getPlayer(), curve.getGame(), curve.getField(), Kurve.Config.Curve, Kurve.Sound.getAudioPlayer());

            curve.setImmunity([copy], 10);
            copy.setImmunity([curve], 10);
            copy.setPosition(curve.getPositionX(), curve.getPositionY());

            for ( var k in curve.getOptions() ) {
                copy.getOptions()[k] = curve.getOptions()[k];
            }

            curve.getOptions().angle += this.helpers.angle / 2;
            copy.getOptions().angle -= this.helpers.angle / 2;

            return copy;
        }
    },

    init: function(curve) {

    },

    act: function(hook, curve) {
        if ( !this.isActive() ) {
            this.getAudioPlayer().play('superpower-hydra', {reset: true});
            this.decrementCount();

            for (var copyIndex in curve.getGame().runningCurves[curve.getPlayer().getId()]) {
                var copy = this.helpers.createCopy.call(this, curve.getGame().runningCurves[curve.getPlayer().getId()][copyIndex]);

                curve.getGame().runningCurves[curve.getPlayer().getId()].push(copy);
            }

            this.setIsActive(true);
        }

        if ( !curve.getGame().isKeyDown(curve.getPlayer().getKeySuperpower()) ) {
            this.setIsActive(false); //super power key has been released, can be used again
        }
    },

    close: function(curve) {

    }
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.REVERSE] = {
    label: 'Hase & Igel',
    oldLabel: 'reverse',
    hooks: [Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME],

    audios: [
        {
            key: 'superpower-reverse',
            source: 'superpower/reverse.mp3'
        }
    ],

    helpers: {
        otherX: undefined,
        otherY: undefined,
        otherAngle: undefined,
    },

    init: function(curve) {
        // Save initial position of each player.
        curve.reverseData = {
            otherX: curve.getPositionX(),
            otherY: curve.getPositionY(),
            otherAngle: curve.getOptions().angle + Math.PI,
        };
    },

    act: function(hook, curve) {
        if ( !this.isActive() ) {
            var otherX = curve.getPositionX();
            var otherY = curve.getPositionY();
            var otherAngle = curve.getOptions().angle;

            curve.setPosition(curve.reverseData.otherX, curve.reverseData.otherY);
            curve.getOptions().angle = curve.reverseData.otherAngle;
            curve.moveToNextFrame();
            curve.reverseData.otherX = otherX;
            curve.reverseData.otherY = otherY;
            curve.reverseData.otherAngle = otherAngle;

            curve.setImmunity([curve], 10);
            this.getAudioPlayer().play('superpower-reverse', {reset: true});
            this.decrementCount();
            this.setIsActive(true);
        }

        if ( !curve.getGame().isKeyDown(curve.getPlayer().getKeySuperpower()) ) {
            this.setIsActive(false); //super power key has been released, can be used again
        }
    },

    close: function(curve) {

    },
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.SQUARE_HEAD] = {
    label: 'Haken schlagen',
    oldLabel: 'square head',
    hooks: [Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME],

    audios: [
        {
            key: 'superpower-square-head',
            source: 'superpower/square-head.mp3'
        }
    ],

    helpers: {
        executionTime: 0,
        dAngleInitial: null,
        previousKeyPressed: null,
        initAct: function(curve) {
            this.helpers.dAngleInitial = curve.getOptions().dAngle;
            this.helpers.executionTime = 6 * Kurve.Game.fps;

            curve.getOptions().angle = this.helpers.getSquaredAngle(curve.getOptions().angle);
            curve.getOptions().dAngle = 0;

            this.setIsActive(true);
            this.decrementCount();
            this.getAudioPlayer().play('superpower-square-head', {reset: true});
        },
        closeAct: function(curve) {
            curve.getOptions().dAngle = this.helpers.dAngleInitial;

            this.setIsActive(false);
        },
        getSquaredAngle: function(angle) {
            return (Math.PI / 2) * Math.round(angle / (Math.PI / 2));
        }
    },

    init: function(curve) {
        //set initial angle always, even if superpower is never used
        this.helpers.dAngleInitial = curve.getOptions().dAngle;
    },

    act: function(hook, curve) {
        if ( !this.isActive() ) this.helpers.initAct.call(this, curve);
        if ( this.helpers.executionTime < 1 ) return this.helpers.closeAct.call(this, curve);

        var keyPressed = null;

        if ( curve.getGame().isKeyDown(curve.getPlayer().getKeyRight()) ) {
            keyPressed = 'right';
        } else if ( curve.getGame().isKeyDown(curve.getPlayer().getKeyLeft()) ) {
            keyPressed = 'left';
        }

        //to move two times in the same direction, the key must be released in between
        if (keyPressed !== null && this.helpers.previousKeyPressed !== keyPressed) {
            this.getAudioPlayer().play('superpower-square-head', {reset: true});
            curve.getOptions().dAngle = Math.PI / 2;
        } else {
            curve.getOptions().dAngle = 0;
        }

        this.helpers.previousKeyPressed = keyPressed;
        this.helpers.executionTime--;
    },

    close: function(curve) {
        this.helpers.closeAct.call(this, curve);
    },
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.CHUCK_NORRIS] = {
    label: 'Tarnhase',
    oldLabel: 'chuck norris',
    hooks: [Kurve.Superpowerconfig.hooks.POWER_UP],
    helpers: {
        initCalled: false,
        styleNode: null,
    },

    init: function(curve) {
        this.setIsActive(true);

        if (!this.helpers.initCalled) {
            var chuckNorrisColor = Kurve.Theming.getThemedValue('field', 'deathMatchColor');
            var styleNode = document.createElement('style');
            var style = document.createTextNode('.' + curve.getPlayer().getId() + ' { color:' + chuckNorrisColor + ' !important; } .' + curve.getPlayer().getId() + ' .superpowerCircle { border-color: ' + Kurve.Theming.getThemedValue('player', 'superpowerColor') + ' !important; }');

            styleNode.appendChild(style);
            document.body.appendChild(styleNode);
            curve.getPlayer().setColor(chuckNorrisColor);

            this.helpers.styleNode = styleNode;
            this.helpers.initCalled = true;
        }
    },

    act: function(hook, curve) {
        return false;
    },

    close: function(curve) {
        if (this.helpers.isRandomSuperpower && this.helpers.styleNode) {
            curve.getPlayer().setColor(null);
            this.helpers.styleNode.parentElement.removeChild(this.helpers.styleNode);
        }
    },
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.NO_SUPERPOWER] = {
    label: 'Hase ohne Plan',
    oldLabel: 'no superpower',
    hooks: [Kurve.Superpowerconfig.hooks.POWER_UP],
    audios: [],
    helpers: {},
    init: function(curve) {
        this.setIsActive(true);
    },
    act: function(hook, curve) {
        return false;
    },
    close: function(curve) {}
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.SHOOT_HOLES] = {
    label: 'Möhrenkanone',
    oldLabel: 'shoot holes',
    hooks: [Kurve.Superpowerconfig.hooks.DRAW_NEXT_FRAME],
    audios: [
        {
            key: 'superpower-shoot-holes',
            source: 'superpower/shoot-holes.mp3'
        }
    ],
    helpers: {
        shotLength: 60
    },
    init: function(curve) {},
    act: function(hook, curve) {
        if ( !this.isActive() ) {
            var shotPositionX = curve.getMovedPositionX(this.helpers.shotLength);
            var shotPositionY = curve.getMovedPositionY(this.helpers.shotLength);

            Kurve.Field.clearLine(curve.getNextPositionX(), curve.getNextPositionY(), shotPositionX, shotPositionY);
            this.decrementCount();
            this.setIsActive(true);
            this.getAudioPlayer().play('superpower-shoot-holes', {reset: true});
        }

        if ( !curve.getGame().isKeyDown(curve.getPlayer().getKeySuperpower()) ) {
            this.setIsActive(false); //super power key has been released, can be used again
        }
    },
    close: function(curve) {}
};

Kurve.Superpowerconfig[Kurve.Superpowerconfig.types.RANDOM] = {
    label: 'Wundertüte',
    oldLabel: 'random',
    hooks: [],
    audios: [],
    helpers: {},
    init: function(curve) {
        var randomSuperpowerType = Kurve.Superpowerconfig.getRandomType(curve);
        var randomSuperpower = Kurve.Factory.getSuperpower(randomSuperpowerType);

        this.label = randomSuperpower.label;
        this.hooks = randomSuperpower.hooks;
        this.helpers = randomSuperpower.helpers;
        this.getType = randomSuperpower.getType;
        this.getHooks = randomSuperpower.getHooks.bind(this);
        this.act = randomSuperpower.act.bind(this);
        this.close = randomSuperpower.close.bind(this);

        this.helpers.isRandomSuperpower = true;

        randomSuperpower.init.call(this, curve);
    },
    act: function(hook, curve) {

    },
    close: function(curve) {

    }
};
