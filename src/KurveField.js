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

Kurve.Field = {
    
    canvas: null,
    pixiApp: null,
    pixiCurves: null,
    pixiDebug: null,
    pixiEffects: null,
    
    width: null,
    height: null,
    
    drawnPixels: {},
    drawnPowerUps: {},
    defaultLineWidth: null,
    drawnPixelPrecision: null,
    
    init: function() {
        this.initWindow();
        this.initCanvas();
        this.initPixi();
        this.initDrawing();
        this.initField();

        // Use setTimeout here because the canvas is only about to be displayed and still has width=0 at this point in time
        setTimeout(function() {
            this.resize();
        }.bind(this), 0);
    },

    initWindow: function() {
        window.addEventListener('resize', function() {
            if (Kurve.Game.isRoundStarted) {
                return; // Do not allow resize during a round
            }

            this.resize();
        }.bind(this));
    },

    initCanvas: function() {
        this.canvas = document.getElementById('field');
    },

    initPixi: function() {
        this.pixiApp = new PIXI.Application({
            view: this.canvas,
            resizeTo: this.canvas.parentElement,
            width: this.canvas.width,
            height: this.canvas.height,
            antialias: true,
            backgroundAlpha: 0,
        });
        this.pixiCurves = new PIXI.Graphics();
        this.pixiField = new PIXI.Graphics();
        this.pixiDebug = new PIXI.Graphics();
        this.pixiEffects = new PIXI.Container();

        this.pixiApp.stage.addChild(this.pixiCurves);
        this.pixiApp.stage.addChild(this.pixiField);
        this.pixiApp.stage.addChild(this.pixiDebug);
        this.pixiApp.stage.addChild(this.pixiEffects);
    },
    
    initField: function() {
        this.canvas = document.getElementById('field');

        this.resize();
    },

    initDrawing: function() {
        this.defaultLineWidth = Kurve.Config.Field.defaultLineWidth;
        this.drawnPixelPrecision = Kurve.Config.Field.drawnPixelPrecision;
    },

    resize: function() {
        // Fix window width in order to prevent window resize to change field size
        document.body.style.height = window.innerHeight + 'px';
        document.body.style.width = window.innerWidth + 'px';

        this.width = window.innerWidth * Kurve.Config.Field.width;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.pixiApp.resize();
        this.drawField();
    },

    clearFieldContent: function() {
        this.drawnPixels = {};
        this.drawnPowerUps = {};

        this.pixiCurves.clear();
        this.pixiDebug.clear();
    },

    drawField: function() {
        var borderColor = u.stringToHex(Kurve.Theming.getThemedValue('field', 'borderColor'));

        var stripeColor = Kurve.Theming.getThemedValue('field', 'borderStripeColor');

        this.pixiField.clear();

        if ( stripeColor === undefined ) {
            this.pixiField.lineStyle(2, borderColor);
            this.pixiField.drawRect(0, 0, this.width, this.height);
        } else {
            this.drawStripedBorder(borderColor, u.stringToHex(stripeColor));
        }
    },

    // Candy-cane style border: the rectangle outline split into alternately colored stripes.
    drawStripedBorder: function(colorA, colorB) {
        var stripeLength = 14;
        var lineWidth = 6; // half of it lies outside the canvas
        var corners = [[0, 0], [this.width, 0], [this.width, this.height], [0, this.height], [0, 0]];
        var stripeIndex = 0;

        for ( var i = 0; i < corners.length - 1; i++ ) {
            var fromX = corners[i][0], fromY = corners[i][1];
            var toX = corners[i + 1][0], toY = corners[i + 1][1];
            var edgeLength = Math.abs(toX - fromX) + Math.abs(toY - fromY);

            for ( var offset = 0; offset < edgeLength; offset += stripeLength ) {
                var start = offset / edgeLength;
                var end = Math.min(offset + stripeLength, edgeLength) / edgeLength;

                this.pixiField.lineStyle(lineWidth, stripeIndex++ % 2 === 0 ? colorA : colorB);
                this.pixiField.moveTo(fromX + (toX - fromX) * start, fromY + (toY - fromY) * start);
                this.pixiField.lineTo(fromX + (toX - fromX) * end, fromY + (toY - fromY) * end);
            }
        }
    },

    // Purely decorative burst of symbols that drift outwards and fade. Only for themes that define crashParticles.
    spawnCrashParticles: function(positionX, positionY) {
        var symbols = Kurve.Theming.getThemedValue('crashParticles', 'symbols');
        var colors = Kurve.Theming.getThemedValue('crashParticles', 'colors');
        var particleCount = 10;
        var lifetimeInFrames = 60;

        if ( symbols === undefined || this.pixiApp === null ) return;

        for ( var i = 0; i < particleCount; i++ ) {
            var particle = new PIXI.Text(symbols[Math.floor(Math.random() * symbols.length)], {
                fontSize: 10 + Math.random() * 10,
                fill: colors[Math.floor(Math.random() * colors.length)],
            });
            var angle = 2 * Math.PI * i / particleCount + Math.random() * 0.5;
            var speed = 1 + Math.random() * 2;

            particle.anchor.set(0.5);
            particle.position.set(positionX, positionY);
            particle.velocityX = Math.cos(angle) * speed;
            particle.velocityY = Math.sin(angle) * speed;
            particle.age = 0;

            this.pixiEffects.addChild(particle);
        }

        if ( this.particleTicker ) return;

        this.particleTicker = function(delta) {
            this.pixiEffects.children.slice().forEach(function(particle) {
                particle.age += delta;
                particle.x += particle.velocityX * delta;
                particle.y += particle.velocityY * delta;
                particle.velocityY += 0.03 * delta; // snow drifts down a little
                particle.rotation += 0.05 * delta;
                particle.alpha = Math.max(0, 1 - particle.age / lifetimeInFrames);

                if ( particle.age >= lifetimeInFrames ) particle.destroy();
            });
        }.bind(this);

        this.pixiApp.ticker.add(this.particleTicker);
    },

    drawLine: function(type, fromPointX, fromPointY, toPointX, toPointY, color, curve) {
        if ( color === undefined ) color = Kurve.Theming.getThemedValue('field', 'defaultColor');

        if (type === 'curve') {
            this.pixiCurves.lineStyle(this.defaultLineWidth, u.stringToHex(color));
            this.pixiCurves.moveTo(fromPointX, fromPointY);
            this.pixiCurves.lineTo(toPointX, toPointY);
        }

        this.addLineToDrawnPixel(type, fromPointX, fromPointY, toPointX, toPointY, color, curve);
    },

    drawUntrackedPoint: function(pointX, pointY, color) {
        if ( color === undefined ) color = Kurve.Theming.getThemedValue('field', 'defaultColor');

        this.pixiCurves.beginFill(u.stringToHex(color));
        this.pixiCurves.lineStyle(0);
        this.pixiCurves.drawCircle(pointX, pointY, 2);
        this.pixiCurves.endFill();
    },

    drawPoint: function(type, pointX, pointY, color, curve) {
        this.drawUntrackedPoint(pointX, pointY, color);
        this.addPointToDrawnPixel(type, pointX, pointY, color, curve);
    },

    clearLine: function(fromPointX, fromPointY, toPointX, toPointY) {
        var interpolatedPoints = u.interpolateTwoPoints(fromPointX, fromPointY, toPointX, toPointY);
        var color = Kurve.Theming.getThemedValue('field', 'backgroundColor');

        for( var pointX in interpolatedPoints ) {
            for( var pointY in interpolatedPoints[pointX]) {
                var pointSurroundings = Kurve.Field.getPointSurroundings(pointX, pointY);

                for (var pointSurroundingX in pointSurroundings) {
                    for (var pointSurroundingY in pointSurroundings[pointSurroundingX]) {
                        var pointSurroundings2 = Kurve.Field.getPointSurroundings(pointSurroundingX, pointSurroundingY);

                        for (var pointSurrounding2X in pointSurroundings2) {
                            for (var pointSurrounding2Y in pointSurroundings2[pointSurrounding2X]) {
                                if ( this.drawnPixels[pointSurrounding2X] !== undefined && this.drawnPixels[pointSurrounding2X][pointSurrounding2Y] !== undefined ) {
                                    this.drawnPixels[pointSurrounding2X][pointSurrounding2Y] = undefined;

                                    if ( Kurve.Config.Debug.fieldDrawnPixels ) {
                                        this.pixiDebug.lineStyle(1, 0xFD379B);
                                        this.pixiDebug.drawRect(pointSurrounding2X, pointSurrounding2Y, 1, 1);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        this.pixiCurves.lineStyle(this.defaultLineWidth * 2, u.stringToHex(color));
        this.pixiCurves.moveTo(fromPointX, fromPointY);
        this.pixiCurves.lineTo(toPointX, toPointY);
    },

    addLineToDrawnPixel: function(type, fromPointX, fromPointY, toPointX, toPointY, color, curve) {
        var interpolatedPoints = u.interpolateTwoPoints(fromPointX, fromPointY, toPointX, toPointY);

        for( var pointX in interpolatedPoints ) {
            for( var pointY in interpolatedPoints[pointX]) {
                this.addPointToDrawnPixel(type, pointX, pointY, color, curve);
            }
        }
    },
    
    addPointToDrawnPixel: function(type, pointX, pointY, color, curve) {
        var pointX0 = u.round(pointX, 0);
        var pointY0 = u.round(pointY, 0);
        var drawnMap = type === 'powerUp' ? this.drawnPowerUps : this.drawnPixels;

        if ( drawnMap[pointX0] === undefined ) {
            drawnMap[pointX0] = {};
        }

        drawnMap[pointX0][pointY0] = {
            color: color,
            curve: curve,
            frameId: Kurve.Game.CURRENT_FRAME_ID
        };

        if ( Kurve.Config.Debug.fieldDrawnPixels ) {
            if (type === 'curve') {
                this.pixiDebug.lineStyle(1, 0x37FDFC);
            } else {
                this.pixiDebug.lineStyle(1, 0xFDFC37);
            }

            this.pixiDebug.drawRect(pointX0, pointY0, 1, 1);
        }
    },
    
    isPointOutOfBounds: function(pointX, pointY) {
        return pointX <= 0 || pointY <= 0 || pointX >= this.width || pointY >= this.height;
    },

    isPointDrawn: function(pointX, pointY) {
        return this.drawnPixels[u.round(pointX, 0)] !== undefined &&
               this.drawnPixels[u.round(pointX, 0)][u.round(pointY, 0)] !== undefined;
    },

    getPowerUpPoint: function(pointX, pointY) {
        var pointX0 = u.round(pointX, 0);
        var pointY0 = u.round(pointY, 0);

        if ( this.drawnPowerUps[pointX0] !== undefined && this.drawnPowerUps[pointX0][pointY0] !== undefined ) {
            return this.drawnPowerUps[pointX0][pointY0];
        } else {
            return false;
        }
    },

    getDrawnPoint: function(pointX, pointY) {
        var pointX0 = u.round(pointX, 0);
        var pointY0 = u.round(pointY, 0);

        if ( this.drawnPixels[pointX0] !== undefined && this.drawnPixels[pointX0][pointY0] !== undefined ) {
            return this.drawnPixels[pointX0][pointY0];
        } else {
            return false;
        }
    },
    
    getRandomPosition: function(borderPadding) {
        if ( borderPadding === undefined ) borderPadding = 80;
        
        var posX = borderPadding + Math.round( (this.width - 2*borderPadding)*Math.random() );
        var posY = borderPadding + Math.round( (this.height - 2*borderPadding)*Math.random() );
        
        return new Kurve.Point(posX, posY);
    },

    getPointSurroundings: function(pointX, pointY) {
        var pointX0 = u.round(pointX, 0);
        var pointY0 = u.round(pointY, 0);
        var pointSurroundings   = {};

        u.addPointToMap(pointSurroundings, pointX0,     pointY0);
        u.addPointToMap(pointSurroundings, pointX0 + 1, pointY0);
        u.addPointToMap(pointSurroundings, pointX0 + 1, pointY0 - 1);
        u.addPointToMap(pointSurroundings, pointX0,     pointY0 - 1);
        u.addPointToMap(pointSurroundings, pointX0 - 1, pointY0 - 1);
        u.addPointToMap(pointSurroundings, pointX0 - 1, pointY0);
        u.addPointToMap(pointSurroundings, pointX0 - 1, pointY0 + 1);
        u.addPointToMap(pointSurroundings, pointX0,     pointY0 + 1);
        u.addPointToMap(pointSurroundings, pointX0 + 1, pointY0 + 1);

        return pointSurroundings;
    }

};
