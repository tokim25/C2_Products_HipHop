/**
 * Created by jhoffsis on 9/21/15.
 */

define( ["marionette"], function (Marionette) {
    return Marionette.ItemView.extend({

        ui: {
            //
            textbox: '.sketch-box-solid',
            itemsContainer: '.reveal-items-container',
            revealItems: '.reveal-item'
        },
        
        events: {
            'click @ui.revealItems': 'onRevealItemClicked'
        },
        
        initialize: function (options) {
            this.template = options.template;
            this.model = options.model;
            this.completedItems = [];
            this.totalItems = this.model.get('items').length;
            this.completed = false;
        },

        onRender: function() {
            TweenMax.set(this.ui.textbox, {autoAlpha: 0.0});

            this.$win = $(window);
            this.$win.on('resize', $.proxy(this.onResize, this));

            setTimeout(function () {
                this.onResize();
            }.bind(this), 200);
        },

        onResize: function () {
            this.winHeight = Math.max(document.documentElement.clientHeight, window.innerHeight || 0)
        },

        onShow: function () {
            trace("ON SHOW", 4);
        },

        onRevealItemClicked: function (e) {
            var $revealItem = $(e.currentTarget),
                index = parseInt($revealItem.attr('data-id')),
                item = this.model.get('items')[index],
                $content = this.ui.textbox.find('.content'),
                offset = $revealItem.offset(),
                $pointer = this.ui.textbox.find('.reveal-text-pointer'),
                $needle = this.ui.itemsContainer.find('.freshman-radio-needle'),
                yBox = offset.top - 40,
                yNeedle = offset.top - $revealItem.height() / 2 - this.ui.itemsContainer.offset().top,
                pointerOffset = 0;

            trace("yBox pre: " + yBox, 4)

            if(yBox + this.ui.textbox.height() > this.winHeight - 20) {
                yBox = this.winHeight - 20 - this.ui.textbox.height();
                pointerOffset = offset.top - yBox - 40;
            }

            trace("yBox post: " + yBox, 4)

            this.updateCompleted(index);

            $('.reveal-item').removeClass('selected');
            $revealItem.addClass('selected');

            TweenMax.to(this.ui.textbox, 0.5, {autoAlpha: 1.0});

            $content.html('<h2>' + item.header + '</h2>' + item.body);

            var pointerTop = 20 + pointerOffset;

            TweenMax.to(this.ui.textbox, 0.4, {top: yBox + 'px'});
            TweenMax.to($pointer, 0.4, {top: pointerTop + 'px'});
            TweenMax.to($needle, 0.4, {top: yNeedle + 'px'});


        },

        updateCompleted: function (index) {
            if (this.completedItems.indexOf(index) <0) {
                this.completedItems.push(index);
            }

            if(this.completedItems.length == this.totalItems) {
                this.setCompleted(true);
            }
        },

        isComplete: function () {
            return this.completed;
        },

        setCompleted: function (bool) {
            this.completed = bool;
        },

        sceneComplete: function () {
            TweenMax.to(this.ui.textbox, 0.5, {autoAlpha: 0.0});
        }


    });

});
